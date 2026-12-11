from util import generate_hmac
from flask import Flask, render_template, request, redirect
from db import close_connection, init_db, get_message, build_sql

app = Flask(__name__)

app.teardown_appcontext(close_connection)
with app.app_context():
    init_db(app)

@app.before_request
def config():
	request.environ["wsgi.input_terminated"] = True

@app.route("/")
def reached():
	return redirect("/create")

@app.route("/create", methods=["GET","POST"])
def index():
	return render_template("create.html")

@app.route("/read", methods=["GET", "POST"])
def read():
	return render_template("read.html")

@app.route("/api/v2/user/create", methods=["POST"])
def make_message():
	secret_key = request.form.get("secret_key").strip()
	username = request.form.get("username").strip()
	message = request.form.get("message").strip()
	secret = request.form.get("secret").strip()
	hmac = generate_hmac(secret_key, username)
	try:
		build_sql("INSERT INTO messages VALUES (:secret_key, :username, :message, :hmac, :secret)",
				 {"secret_key": secret_key, "username":username, "message":message,"hmac": hmac, "secret": secret})
		
		return {"status": "success", "code": 200, "message": f"Message created Successfully."}
	except Exception as e:
		print(e,flush=True)
		return {"status": "fail", "code": 500, "message": f"Failed to create message."}

	
@app.route("/api/v2/user/get", methods=["GET"])
def read_message():
	hmac = request.args.get("hmac").strip()
	try:
		data = get_message("SELECT * FROM messages WHERE hmac = :hmac", {"hmac": hmac}, one=True)
		if data["secret"]:
			return {"status": "fail", "code": 403, "message": f"This is secret message."}
		else:
			return {"status": "success", "code": 200, "message": f"{data['message']}"}
	except Exception as e:
		print(e, flush=True)
		return {"status": "fail", "code": 500, "message": f"There is no message."}


@app.route("/api/v1/user/delete", methods=["GET"])
def delete_message():
	hmac = request.args.get("hmac").strip()
	try:
		build_sql("DELETE FROM messages WHERE hmac = :hmac", {"hmac": hmac})

		return {"status": "success", "code": 200, "message": f"Message deleted Successfully."}
	except Exception as e:
		print(e,flush=True)
		return {"status": "fail", "code": 500, "message": f"Failed to delete message."}
		

@app.route("/api/v1/user/update", methods=["GET"])
def update_value():
	secret_key = request.args.get("secret_key").strip()
	username = request.args.get("username").strip()
	key = request.args.get("key").strip()
	value = request.args.get("value").strip()

	with open("secret_key", "r") as f:
		SECRET_KEY = f.read().strip()

	if secret_key == SECRET_KEY or len(secret_key) > 88:
		return {"status": "fail", "code": 403, "message": "Admin secret key is avaliable in localhost."}
	
	if key != "message" and key != "secret":
		return {"status": "fail", "code": 400, "message": "Invalid key name."}

	hmac = generate_hmac(secret_key, username)
	try:
		build_sql(f"UPDATE messages SET {key} = :value WHERE hmac = :hmac", {"value": value, "hmac": hmac})
		return {"status": "success", "code": 200, "message": "Message updated Successfully."}

	except Exception as e:
		print(e, flush=True)
		return {"status": "fail", "code": 500, "message": f"{e}"}



if __name__ == "__main__":
    app.run(host="0.0.0.0", port=8002)