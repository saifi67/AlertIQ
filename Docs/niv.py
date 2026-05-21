import os
import requests
import base64
import json

invoke_url = "https://integrate.api.nvidia.com/v1/chat/completions"
stream = True

# It's best practice to load the API key from an environment variable:
# api_key = os.environ.get("NVIDIA_API_KEY", "your_fallback_key")
api_key = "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"

def read_b64(path):
    with open(path, "rb") as f:
        return base64.b64encode(f.read()).decode()

headers = {
    "Authorization": f"Bearer {api_key}",
    "Accept": "text/event-stream" if stream else "application/json"
}

# 1. Added a real question to the "content" field
payload = {
    "model": "google/gemma-4-31b-it",
    "messages": [
        {
            "role": "user",
            "content": "Explain the concept of neural networks in two short sentences."
        }
    ],
    "max_tokens": 16384,
    "temperature": 1.00,
    "top_p": 0.95,
    "stream": stream,
    "chat_template_kwargs": {"enable_thinking": True},
}

response = requests.post(invoke_url, headers=headers, json=payload, stream=stream)
response.raise_for_status() # Check for HTTP errors (e.g., 401 Unauthorized)

if stream:
    print("Streaming response:\n")
    for line in response.iter_lines():
        if line:
            decoded_line = line.decode("utf-8")
            
            # 2. Parse the Server-Sent Events (SSE) format
            if decoded_line.startswith("data: "):
                data_str = decoded_line[len("data: "):]
                
                # The stream usually ends with a "[DONE]" message
                if data_str == "[DONE]":
                    break
                    
                try:
                    data_json = json.loads(data_str)
                    # Extract the text token from the chunk
                    delta = data_json.get("choices", [{}])[0].get("delta", {})
                    if "content" in delta and delta["content"]:
                        # Print the token immediately without a newline
                        print(delta["content"], end="", flush=True)
                except json.JSONDecodeError:
                    # Ignore unparseable lines
                    pass
    print("\n") # Add a final newline when the stream is done
else:
    # Handle the non-streaming JSON response
    response_data = response.json()
    print(response_data["choices"][0]["message"]["content"])