FRAMEWORK_CONFIG = {
    "sklearn": {
        "base_image": "python:3.11-slim",
        "install_commands": "RUN pip install --no-cache-dir scikit-learn numpy fastapi uvicorn",
    },
    "tensorflow": {
        "base_image": "python:3.11-slim",
        "install_commands": "RUN pip install --no-cache-dir tensorflow-cpu numpy fastapi uvicorn",
    },
    "pytorch": {
        "base_image": "python:3.11-slim",
        "install_commands": """RUN pip install --no-cache-dir fastapi uvicorn numpy
RUN pip install --no-cache-dir torch --index-url https://download.pytorch.org/whl/cpu""",
    },
    "onnx": {
        "base_image": "python:3.11-slim",
        "install_commands": "RUN pip install --no-cache-dir onnxruntime numpy fastapi uvicorn",
    },
}

def generate_dockerfile(framework: str, model_id: str) -> tuple[str, str]:
    config = FRAMEWORK_CONFIG.get(framework)
    if not config:
        raise ValueError(f"Unsupported framework: {framework}")

    dockerfile = f"""FROM {config["base_image"]}
WORKDIR /app
{config["install_commands"]}
COPY model_file /app/model_file
COPY main.py /app/main.py
EXPOSE 8080
CMD ["uvicorn", "main:app", "--host", "0.0.0.0", "--port", "8080"]
"""

    wrapper = generate_wrapper(framework)
    return dockerfile, wrapper


def generate_wrapper(framework: str) -> str:
    if framework == "sklearn":
        return '''import pickle
import numpy as np
from fastapi import FastAPI

app = FastAPI()

with open("/app/model_file", "rb") as f:
    model = pickle.load(f)

@app.get("/health")
def health():
    return {"status": "ok", "model_type": str(type(model).__name__)}

@app.post("/predict")
def predict(data: dict):
    try:
        features = np.array(data.get("features", []))
        result = model.predict(features.reshape(1, -1))
        return {"prediction": result.tolist()}
    except Exception as e:
        return {"error": str(e), "tip": "Send features as list e.g. {features: [1.0, 2.0, 3.0]}"}
'''

    if  framework == "pytorch":
        return '''import torch
import numpy as np
from fastapi import FastAPI

app = FastAPI()

# Handle both full model saves and state_dict saves
raw = torch.load("/app/model_file", map_location="cpu", weights_only=False)
if isinstance(raw, dict) or isinstance(raw, torch.nn.Module.__class__):
    # It\'s a state dict - we serve it as-is, predictions return the dict info
    model = raw
    is_state_dict = True
else:
    model = raw
    if hasattr(model, "eval"):
        model.eval()
    is_state_dict = False

@app.get("/health")
def health():
    return {
        "status": "ok",
        "model_type": "state_dict" if is_state_dict else "full_model",
        "keys": list(model.keys())[:5] if is_state_dict else "n/a"
    }

@app.post("/predict")
def predict(data: dict):
    if is_state_dict:
        return {
            "info": "Model loaded as state_dict (weights only)",
            "layer_count": len(model.keys()),
            "layers": list(model.keys())[:10],
            "message": "Upload a full model (torch.save(model)) for predictions"
        }
    try:
        with torch.no_grad():
            tensor = torch.FloatTensor(data.get("features", []))
            result = model(tensor.unsqueeze(0))
        return {"prediction": result.tolist()}
    except Exception as e:
        return {"error": str(e)}
'''

    if framework == "onnx":
        return '''import onnxruntime as ort
import numpy as np
from fastapi import FastAPI
app = FastAPI()

session = ort.InferenceSession("/app/model_file")
input_name = session.get_inputs()[0].name

@app.get("/health")
def health(): return {"status": "ok"}

@app.post("/predict")
def predict(data: dict):
    arr = np.array(data["features"], dtype=np.float32)
    result = session.run(None, {input_name: arr.reshape(1, -1)})
    return {"prediction": result[0].tolist()}
'''

    if framework == "tensorflow":
        return '''import tensorflow as tf
import numpy as np
from fastapi import FastAPI
app = FastAPI()

model = tf.keras.models.load_model("/app/model_file")

@app.get("/health")
def health(): return {"status": "ok"}

@app.post("/predict")
def predict(data: dict):
    arr = np.array(data["features"], dtype=np.float32)
    result = model.predict(arr.reshape(1, -1))
    return {"prediction": result.tolist()}
'''

    return '''from fastapi import FastAPI
app = FastAPI()
@app.get("/health")
def health(): return {"status": "ok"}
@app.post("/predict")
def predict(data: dict): return {"prediction": "implement for your framework"}
'''