
from flask import Flask, jsonify
from flask_cors import CORS
import os

app = Flask(__name__)

# Allow requests from our GitHub Pages website
CORS(
    app,
    resources={
        r"/api/*": {
            "origins": [
                "https://budibhanusriprakash25csm-ctrl.github.io"
            ]
        }
    }
)

@app.route("/")
def home():
    return jsonify({
        "project": "ELS",
        "message": "Evidence Localization System API is running!"
    })

@app.route("/api/health")
def health():
    return jsonify({
        "status": "success",
        "message": "ELS backend is working"
    })

if __name__ == "__main__":
    port = int(os.environ.get("PORT", 5000))
    app.run(host="0.0.0.0", port=port)

