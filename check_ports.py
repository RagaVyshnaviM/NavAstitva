import socket

def check_port(host, port):
    s = socket.socket(socket.AF_INET, socket.SOCK_STREAM)
    s.settimeout(1.0)
    try:
        s.connect((host, port))
        s.close()
        return True
    except:
        return False

print(f"Port 8000 (Backend): {'UP' if check_port('127.0.0.1', 8000) else 'DOWN'}")
print(f"Port 5173 (Frontend): {'UP' if check_port('127.0.0.1', 5173) else 'DOWN'}")
