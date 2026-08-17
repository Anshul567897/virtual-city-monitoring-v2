from flask import Flask, request, jsonify, session, send_from_directory, redirect, url_for
from werkzeug.security import generate_password_hash, check_password_hash
from pathlib import Path
import sqlite3, secrets, os, smtplib
from email.message import EmailMessage
from datetime import datetime, timedelta, timezone
from dotenv import load_dotenv

load_dotenv()

BASE_DIR = Path(__file__).resolve().parent.parent
load_dotenv(BASE_DIR / '.env')
DB_PATH = BASE_DIR / 'virtual_city.db'
app = Flask(__name__, static_folder=None)
app.secret_key = os.environ.get('VIRTUAL_CITY_SECRET', 'change-this-secret-before-production')
app.config.update(
    SESSION_COOKIE_HTTPONLY=True,
    SESSION_COOKIE_SAMESITE='Lax',
    SESSION_COOKIE_SECURE=os.environ.get('FLASK_HTTPS', '0') == '1',
    PERMANENT_SESSION_LIFETIME=timedelta(days=30),
)


def db():
    conn = sqlite3.connect(DB_PATH)
    conn.row_factory = sqlite3.Row
    return conn


def init_db():
    with db() as conn:
        conn.execute('''CREATE TABLE IF NOT EXISTS users (
            id INTEGER PRIMARY KEY AUTOINCREMENT,
            full_name TEXT NOT NULL,
            email TEXT NOT NULL UNIQUE COLLATE NOCASE,
            password_hash TEXT NOT NULL,
            created_at TEXT NOT NULL
        )''')
        conn.execute('''CREATE TABLE IF NOT EXISTS password_resets (
            id INTEGER PRIMARY KEY AUTOINCREMENT,
            user_id INTEGER NOT NULL,
            token_hash TEXT NOT NULL UNIQUE,
            expires_at TEXT NOT NULL,
            used INTEGER NOT NULL DEFAULT 0,
            FOREIGN KEY(user_id) REFERENCES users(id) ON DELETE CASCADE
        )''')

        conn.execute('''CREATE TABLE IF NOT EXISTS alerts (
            id INTEGER PRIMARY KEY AUTOINCREMENT,
            location TEXT NOT NULL,
            alert_type TEXT NOT NULL,
            severity TEXT NOT NULL,
            title TEXT NOT NULL,
            description TEXT,
            reported_by INTEGER NOT NULL,
            created_at TEXT NOT NULL,
            status TEXT NOT NULL DEFAULT 'Active',
            resolved_at TEXT,
            FOREIGN KEY(reported_by) REFERENCES users(id) ON DELETE CASCADE
        )''')


def json_error(message, status=400):
    return jsonify({'ok': False, 'message': message}), status


def current_user():
    uid = session.get('user_id')
    if not uid:
        return None
    with db() as conn:
        return conn.execute('SELECT id, full_name, email, created_at FROM users WHERE id=?', (uid,)).fetchone()


def public_user(user):
    return {'id': user['id'], 'full_name': user['full_name'], 'email': user['email'], 'created_at': user['created_at']}


@app.get('/api/me')
def me():
    user = current_user()
    if not user:
        return jsonify({'authenticated': False})
    return jsonify({'authenticated': True, 'user': public_user(user)})


@app.post('/api/signup')
def signup():
    data = request.get_json(silent=True) or request.form
    full_name = str(data.get('fullName', '')).strip()
    email = str(data.get('email', '')).strip().lower()
    password = str(data.get('password', ''))
    confirm = str(data.get('confirmPassword', ''))

    if len(full_name) < 2:
        return json_error('Please enter your full name.')
    if '@' not in email or '.' not in email.split('@')[-1]:
        return json_error('Please enter a valid email address.')
    if len(password) < 8:
        return json_error('Password must contain at least 8 characters.')
    if password != confirm:
        return json_error('Passwords do not match.')

    with db() as conn:
        exists = conn.execute('SELECT 1 FROM users WHERE email=?', (email,)).fetchone()
        if exists:
            return json_error('An account with this email already exists.', 409)
        conn.execute(
            'INSERT INTO users(full_name,email,password_hash,created_at) VALUES(?,?,?,?)',
            (full_name, email, generate_password_hash(password), datetime.now(timezone.utc).isoformat())
        )

    return jsonify({'ok': True, 'message': 'Account created successfully. You can now sign in.'})


@app.post('/api/login')
def login():
    data = request.get_json(silent=True) or request.form
    email = str(data.get('email', '')).strip().lower()
    password = str(data.get('password', ''))
    remember = bool(data.get('rememberMe', False))

    with db() as conn:
        user = conn.execute('SELECT * FROM users WHERE email=?', (email,)).fetchone()

    if not user or not check_password_hash(user['password_hash'], password):
        return json_error('Incorrect email or password.', 401)

    session.clear()
    session.permanent = remember
    session['user_id'] = user['id']
    return jsonify({'ok': True, 'message': 'Signed in successfully.', 'redirect': '/city.html'})

@app.get('/api/me')
def get_current_user():

    if 'user_id' not in session:
        return jsonify({
            'error': 'Not authenticated'
        }), 401

    with db() as conn:
        user = conn.execute(
            'SELECT id, name, email FROM users WHERE id=?',
            (session['user_id'],)
        ).fetchone()

    if not user:
        session.clear()

        return jsonify({
            'error': 'User not found'
        }), 401

    return jsonify({
        'id': user['id'],
        'name': user['name'],
        'email': user['email']
    })




@app.post('/api/logout')
def logout():
    session.clear()
    return jsonify({'ok': True, 'redirect': '/pages/login.html'})

# =========================================================
# WEATHER API
# =========================================================

def calculate_pm25_aqi(pm25):
    """
    Calculate a PM2.5-based US EPA AQI estimate.

    This uses the EPA PM2.5 AQI breakpoints.
    """

    if pm25 is None:
        return None

    pm25 = float(pm25)

    # PM2.5 AQI breakpoints
    breakpoints = [
        (0.0, 9.0, 0, 50),
        (9.1, 35.4, 51, 100),
        (35.5, 55.4, 101, 150),
        (55.5, 125.4, 151, 200),
        (125.5, 225.4, 201, 300),
        (225.5, 325.4, 301, 500),
    ]

    # EPA AQI calculation uses PM2.5 truncated to 0.1
    pm25 = int(pm25 * 10) / 10

    for c_low, c_high, i_low, i_high in breakpoints:

        if c_low <= pm25 <= c_high:

            aqi = (
                (i_high - i_low)
                / (c_high - c_low)
                * (pm25 - c_low)
                + i_low
            )

            return round(aqi)

    # Above the highest breakpoint
    if pm25 > 325.4:
        return 500

    return 0

@app.get('/api/weather')
def get_weather():

    api_key = os.environ.get('WEATHER_API_KEY')

    if not api_key:
        return jsonify({
            'ok': False,
            'message': 'WeatherAPI key is not configured.'
        }), 500

    try:

        import requests

        response = requests.get(
            'https://api.weatherapi.com/v1/current.json',
            params={
                'key': api_key,
                'q': 'Akota, Vadodara, Gujarat, India',
                'aqi': 'yes'
            },
            timeout=10
        )

        response.raise_for_status()

        data = response.json()

        current = data.get('current', {})
        location = data.get('location', {})
        air_quality = current.get('air_quality', {})

        pm2_5 = air_quality.get('pm2_5')

        calculated_aqi = calculate_pm25_aqi(pm2_5)

        return jsonify({
            'ok': True,

            'location': {
                'name': location.get('name'),
                'region': location.get('region'),
                'country': location.get('country')
            },

            'temperature_c': current.get('temp_c'),

            'feels_like_c':
                current.get('feelslike_c'),

            'condition':
                current.get('condition', {}).get('text'),

            'condition_icon':
                current.get('condition', {}).get('icon'),

            'is_day':
                current.get('is_day'),

            'precip_mm':
                current.get('precip_mm'),

            'cloud':
                current.get('cloud'),

            'humidity':
                current.get('humidity'),

            'wind_kph':
                current.get('wind_kph'),

            'aqi': calculated_aqi,

            'pm2_5': air_quality.get(
                'pm2_5'
            ),

            'updated_at':
                location.get('localtime')
        })

    except requests.RequestException as exc:

        app.logger.exception(
            'WeatherAPI request failed: %s',
            exc
        )

        return jsonify({
            'ok': False,
            'message': 'Unable to retrieve weather data.'
        }), 502

    except Exception as exc:

        app.logger.exception(
            'Weather endpoint error: %s',
            exc
        )

        return jsonify({
            'ok': False,
            'message': 'Weather service error.'
        }), 500

@app.post('/api/alerts')
def create_alert():
    user = current_user()

    if not user:
        return json_error('You must be signed in to report an alert.', 401)

    data = request.get_json(silent=True) or request.form

    location = str(data.get('location', '')).strip()
    alert_type = str(data.get('alertType', '')).strip()
    severity = str(data.get('severity', '')).strip()
    title = str(data.get('title', '')).strip()
    description = str(data.get('description', '')).strip()

    if not location:
        return json_error('Please select a location.')

    if not alert_type:
        return json_error('Please select an alert type.')

    if severity not in ('Warning', 'Critical'):
        return json_error('Invalid alert severity.')

    if not title:
        return json_error('Please enter an alert title.')

    with db() as conn:
        cursor = conn.execute(
            '''
            INSERT INTO alerts (
                location,
                alert_type,
                severity,
                title,
                description,
                reported_by,
                created_at,
                status
            )
            VALUES (?, ?, ?, ?, ?, ?, ?, ?)
            ''',
            (
                location,
                alert_type,
                severity,
                title,
                description,
                user['id'],
                datetime.now(timezone.utc).isoformat(),
                'Active'
            )
        )

        alert_id = cursor.lastrowid

    return jsonify({
        'ok': True,
        'message': 'Alert reported successfully.',
        'alert_id': alert_id
    }), 201

@app.get('/api/alerts')
# def get_service_id(location):

#     value = str(location or '').strip().lower()

#     service_map = {
#         'hospital': 'hospital',
#         'city hospital': 'hospital',
#         'novanagar citycare hospital': 'hospital',

#         'police': 'police',
#         'police station': 'police',
#         'central police station': 'police',

#         'fire': 'fire',
#         'fire station': 'fire',

#         'power': 'powerplant',
#         'power plant': 'powerplant',

#         'park': 'park',
#         'central park': 'park',

#         'school': 'school',

#         'college': 'college',

#         'bus': 'bus',
#         'bus terminal': 'bus',

#         'railway': 'railway',
#         'railway station': 'railway',

#         'industrial': 'industrial',
#         'industrial area': 'industrial',
#         'industrial complex': 'industrial',

#         'weather': 'weather',
#         'weather station': 'weather'
#     }

#     return service_map.get(value)


@app.get('/api/alerts')
def get_alerts():

    user = current_user()

    if not user:
        return json_error(
            'You must be signed in to view alerts.',
            401
        )

    with db() as conn:

        rows = conn.execute(
            '''
            SELECT
                alerts.id,
                alerts.location,
                alerts.alert_type,
                alerts.severity,
                alerts.title,
                alerts.description,
                alerts.created_at,
                alerts.status,
                alerts.reported_by,
                users.full_name AS reported_by_name
            FROM alerts
            JOIN users
                ON users.id = alerts.reported_by
            WHERE alerts.status = 'Active'
            ORDER BY alerts.created_at DESC
            '''
        ).fetchall()


    alerts = []


    for row in rows:

        alerts.append({

            'id': row['id'],

            'location': row['location'],

            # 'service_id':
            #     get_service_id(
            #         row['location']
            #     ),

            'alert_type':
                row['alert_type'],

            'severity':
                row['severity'],

            'title':
                row['title'],

            'description':
                row['description'],

            'created_at':
                row['created_at'],

            'status':
                row['status'],

            'reported_by':
                row['reported_by_name'],

            'can_resolve':
                row['reported_by'] == user['id']
        })


    return jsonify({
        'ok': True,
        'alerts': alerts
    })

# =========================================================
# ANALYTICS ALERT HISTORY
# Returns active + resolved alerts for Analytics only.
# Does NOT affect the normal Alerts page.
# =========================================================

@app.get('/api/alerts/history')
def get_alert_history():

    user = current_user()

    if not user:

        return json_error(
            'You must be signed in to view alert history.',
            401
        )


    with db() as conn:

        rows = conn.execute(
            '''
            SELECT
                alerts.id,
                alerts.location,
                alerts.alert_type,
                alerts.severity,
                alerts.title,
                alerts.description,
                alerts.created_at,
                alerts.status,
                alerts.resolved_at,
                alerts.reported_by,
                users.full_name AS reported_by_name

            FROM alerts

            JOIN users
                ON users.id = alerts.reported_by

            ORDER BY alerts.created_at DESC
            '''
        ).fetchall()


    alerts = []


    for row in rows:

        alerts.append({

            'id':
                row['id'],

            'location':
                row['location'],

            'alert_type':
                row['alert_type'],

            'severity':
                row['severity'],

            'title':
                row['title'],

            'description':
                row['description'],

            'created_at':
                row['created_at'],

            'status':
                row['status'],

            'resolved_at':
                row['resolved_at'],

            'reported_by':
                row['reported_by_name']

        })


    return jsonify({

        'ok': True,

        'alerts':
            alerts

    })

@app.post('/api/alerts/<int:alert_id>/resolve')
def resolve_alert(alert_id):

    user = current_user()

    if not user:
        return json_error(
            'You must be signed in to resolve an alert.',
            401
        )

    with db() as conn:

        alert = conn.execute(
            '''
            SELECT id, reported_by, status
            FROM alerts
            WHERE id=?
            ''',
            (alert_id,)
        ).fetchone()

        if not alert:
            return json_error(
                'Alert not found.',
                404
            )

        if alert['status'] != 'Active':
            return json_error(
                'This alert is already resolved.'
            )

        # Only the user who reported the alert
        # can resolve it.
        if alert['reported_by'] != user['id']:
            return json_error(
                'You can only resolve alerts reported by you.',
                403
            )

        conn.execute(
            '''
            UPDATE alerts
            SET status='Resolved',
                resolved_at=?
            WHERE id=?
            ''',
            (
                datetime.now(timezone.utc).isoformat(),
                alert_id
            )
        )

    return jsonify({
        'ok': True,
        'message': 'Alert resolved successfully.'
    })

@app.post('/api/delete-account')
def delete_account():
    user = current_user()
    if not user:
        return json_error('You are not signed in.', 401)

    data = request.get_json(silent=True) or request.form
    password = str(data.get('password', ''))
    if not password:
        return json_error('Enter your password to delete the account.')

    with db() as conn:
        row = conn.execute('SELECT password_hash FROM users WHERE id=?', (user['id'],)).fetchone()
        if not row or not check_password_hash(row['password_hash'], password):
            return json_error('Incorrect password.', 401)
        conn.execute('DELETE FROM password_resets WHERE user_id=?', (user['id'],))
        conn.execute('DELETE FROM users WHERE id=?', (user['id'],))

    session.clear()
    return jsonify({'ok': True, 'message': 'Your account has been deleted.', 'redirect': '/pages/login.html'})


def make_reset_token(user_id):
    raw = secrets.token_urlsafe(32)
    token_hash = generate_password_hash(raw)
    expires = datetime.now(timezone.utc) + timedelta(minutes=30)
    with db() as conn:
        conn.execute('UPDATE password_resets SET used=1 WHERE user_id=? AND used=0', (user_id,))
        conn.execute('INSERT INTO password_resets(user_id, token_hash, expires_at) VALUES(?,?,?)',
                     (user_id, token_hash, expires.isoformat()))
    return raw, expires


def send_reset_email(email, link):
    host = os.environ.get('SMTP_HOST')
    port = int(os.environ.get('SMTP_PORT', '587'))
    username = os.environ.get('SMTP_USERNAME')
    password = os.environ.get('SMTP_PASSWORD')
    sender = os.environ.get('SMTP_FROM', username or 'no-reply@virtual-city.local')
    if not all([host, username, password]):
        return False
    msg = EmailMessage()
    msg['Subject'] = 'Virtual City password reset'
    msg['From'] = sender
    msg['To'] = email
    msg.set_content(f'Use this link to reset your Virtual City password. It expires in 30 minutes:\n\n{link}\n')
    with smtplib.SMTP(host, port, timeout=15) as smtp:
        smtp.starttls()
        smtp.login(username, password)
        smtp.send_message(msg)
    return True


@app.post('/api/forgot-password')
def forgot_password():
    data = request.get_json(silent=True) or request.form
    email = str(data.get('email', '')).strip().lower()
    generic = 'If an account exists for that email, a password reset link has been prepared.'

    with db() as conn:
        user = conn.execute('SELECT id, email FROM users WHERE email=?', (email,)).fetchone()
    if not user:
        return jsonify({'ok': True, 'message': generic})

    raw, expires = make_reset_token(user['id'])
    link = url_for('reset_page', token=raw, _external=True)
    try:
        emailed = send_reset_email(user['email'], link)
    except Exception as exc:
        app.logger.exception('Reset email failed: %s', exc)
        emailed = False

    # Local/demo fallback: the link is printed to the Flask terminal.
    app.logger.warning('PASSWORD RESET LINK (local fallback): %s', link)
    response = {'ok': True, 'message': generic}
    if not emailed and app.debug:
        response['dev_reset_link'] = link
    return jsonify(response)


@app.post('/api/reset-password')
def reset_password():
    data = request.get_json(silent=True) or request.form
    token = str(data.get('token', ''))
    password = str(data.get('password', ''))
    confirm = str(data.get('confirmPassword', ''))
    if len(password) < 8:
        return json_error('Password must contain at least 8 characters.')
    if password != confirm:
        return json_error('Passwords do not match.')

    now = datetime.now(timezone.utc)
    with db() as conn:
        rows = conn.execute('SELECT * FROM password_resets WHERE used=0').fetchall()
        match = None
        for row in rows:
            if datetime.fromisoformat(row['expires_at']) <= now:
                conn.execute('UPDATE password_resets SET used=1 WHERE id=?', (row['id'],))
                continue
            if check_password_hash(row['token_hash'], token):
                match = row
                break
        if not match:
            return json_error('This reset link is invalid or expired.', 400)
        conn.execute('UPDATE users SET password_hash=? WHERE id=?',
                     (generate_password_hash(password), match['user_id']))
        conn.execute('UPDATE password_resets SET used=1 WHERE id=?', (match['id'],))

    return jsonify({'ok': True, 'message': 'Password reset successfully.', 'redirect': '/pages/login.html'})


@app.get('/pages/reset-password.html')
def reset_page():
    return send_from_directory(BASE_DIR / 'pages', 'reset-password.html')


@app.get('/pages/account.html')
def account_page():
    if not current_user():
        return redirect('/pages/login.html')
    return send_from_directory(BASE_DIR / 'pages', 'account.html')


@app.before_request
def protect_pages():
    # Protect the actual city application. Assets remain public.
    if request.path == '/city.html' and not current_user():
        return redirect('/pages/login.html')


@app.get('/')
def home():
    return send_from_directory(BASE_DIR, 'index.html')


@app.get('/<path:path>')
def files(path):
    return send_from_directory(BASE_DIR, path)


if __name__ == '__main__':
    init_db()
    app.run(host='127.0.0.1', port=5000, debug=True)
