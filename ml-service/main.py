from fastapi import FastAPI, HTTPException
from pydantic import BaseModel
from framework_detector import detect_framework
from dockerfile_generator import generate_dockerfile
import docker
import os

app = FastAPI(title="SmartML Build Service")

class DetectRequest(BaseModel):
    file_path: str
    original_name: str

class BuildRequest(BaseModel):
    model_id: str
    file_path: str
    framework: str
    deployment_id: str

@app.get("/health")
def health():
    return {"status": "ok"}

@app.post("/detect-framework")
def detect(req: DetectRequest):
    framework = detect_framework(req.file_path, req.original_name)
    if not framework:
        raise HTTPException(400, "Cannot detect model framework. Supported: sklearn, tensorflow, pytorch, onnx")
    return {"framework": framework}

@app.post("/generate-dockerfile")
def gen_dockerfile(req: BuildRequest):
    dockerfile, wrapper = generate_dockerfile(req.framework, req.model_id)
    return {"dockerfile": dockerfile, "wrapper": wrapper}

@app.post("/build")
def build_image(req: BuildRequest):
    # Generate files
    dockerfile_content, wrapper_content = generate_dockerfile(req.framework, req.model_id)
    
    # Create temp build directory
    build_dir = f"/tmp/smartml-builds/{req.model_id}"
    os.makedirs(build_dir, exist_ok=True)
    
    # Copy model file to build dir
    import shutil
    shutil.copy(req.file_path, f"{build_dir}/model_file")
    
    # Write Dockerfile and wrapper
    with open(f"{build_dir}/Dockerfile", "w") as f:
        f.write(dockerfile_content)
    with open(f"{build_dir}/main.py", "w") as f:
        f.write(wrapper_content)
    
    # Build Docker image
    client = docker.from_env()
    image_tag = f"smartml-{req.model_id}:latest"
    
    try:
        client.images.build(path=build_dir, tag=image_tag, rm=True)
        return {"status": "built", "image_tag": image_tag}
    except docker.errors.BuildError as e:
        raise HTTPException(500, f"Build failed: {str(e)}")
class RunRequest(BaseModel):
    image_tag: str
    deployment_id: str
    port: int

@app.post("/run")
def run_container(req: RunRequest):
    client = docker.from_env()
    try:
        container = client.containers.run(
            req.image_tag,
            detach=True,
            ports={'8080/tcp': req.port},
            mem_limit='512m',
            nano_cpus=500_000_000,  # 0.5 CPU
            restart_policy={"Name": "on-failure", "MaximumRetryCount": 3},
            labels={"smartml": "true", "deployment_id": req.deployment_id}
        )
        endpoint = f"http://localhost:{req.port}/predict"
        return {
            "status": "running",
            "container_id": container.short_id,
            "endpoint": endpoint
        }
    except docker.errors.APIError as e:
        raise HTTPException(500, f"Container run failed: {str(e)}")