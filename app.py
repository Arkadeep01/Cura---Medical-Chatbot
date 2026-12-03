from flask import Flask, app, render_template, request, jsonify

app = Flask(__name__)

@app.route("/")
def index():
    return render_template("index.html")

# @app.route("/get", methods=["POST"])
# def chat():
#     msg = request.form["msg"]
#     return get_answer(msg)   # plain text return karein


if __name__ == "__main__":
    app.run(debug=True)