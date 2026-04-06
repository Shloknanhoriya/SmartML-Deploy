import os

def detect_framework(file_path: str, original_name: str) -> str:
    """Detect ML framework from file extension."""
    ext = os.path.splitext(original_name)[1].lower()
    
    ext_map = {
        '.pkl': 'sklearn',
        '.joblib': 'sklearn',
        '.h5': 'tensorflow',
        '.keras': 'tensorflow',
        '.onnx': 'onnx',
        '.pt': 'pytorch',
        '.pth': 'pytorch',
    }
    
    detected = ext_map.get(ext)
    
    if detected:
        print(f"Detected framework: {detected} from extension: {ext}")
        return detected
    
    # Fallback: magic bytes
    try:
        with open(file_path, 'rb') as f:
            header = f.read(8)
        if header[:8] == b'\x89HDF\r\n\x1a\n':
            return 'tensorflow'
        if header[:2] in [b'\x80\x02', b'\x80\x03', b'\x80\x04', b'\x80\x05']:
            return 'sklearn'  # pickle magic bytes
    except:
        pass
    
    return 'sklearn'  # safe default