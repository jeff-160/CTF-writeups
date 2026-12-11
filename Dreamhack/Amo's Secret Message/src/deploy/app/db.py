import sqlite3
from flask import g
from util import generate_hmac

DATABASE = 'database.db'

def get_db():
    db = getattr(g, '_database', None)
    if db is None:
        db = g._database = sqlite3.connect(DATABASE)
        db.row_factory = sqlite3.Row
    return db

def close_connection(exception=None):
    db = getattr(g, '_database', None)
    if db is not None:
        db.close()

def init_db(app):
    with app.app_context():
        db = get_db()
        with app.open_resource('schema.sql', mode='r') as f:
            db.cursor().executescript(f.read())
        db.commit()

    with open('secret_key', 'r') as f:
        secret_key = f.read().strip()

    with open('/flag', 'r') as f:
        flag = f.read().strip()

    username = "admin"
    hmac = generate_hmac(secret_key, username)
    print(f'init hmac: {hmac}',flush=True)
    secret = 1

    try:
        build_sql(
            'INSERT INTO messages VALUES (:secret_key, :username, :message, :hmac, :secret)',
            {"secret_key": secret_key, "username": username, "message": flag, "hmac": hmac, "secret": secret}
        )
    except Exception as e:
        print(e, flush=True)


def get_message(query, args=(), one=False):
    cur = get_db().execute(query, args)
    rv = cur.fetchall()
    cur.close()
    return (rv[0] if rv else None) if one else rv

def build_sql(query, args=()):
    db = get_db()
    cur = db.cursor()
    cur.execute(query, args)
    db.commit()
    rowcount = cur.rowcount
    cur.close()
    return rowcount
