import http.server,sys
class H(http.server.BaseHTTPRequestHandler):
    def do_OPTIONS(s): s.send_response(200);s.send_header('Access-Control-Allow-Origin','*');s.send_header('Access-Control-Allow-Headers','*');s.end_headers()
    def do_POST(s):
        d=s.rfile.read(int(s.headers['content-length']));open('/tmp/gi/'+s.path.strip('/').replace('/','_'),'wb').write(d);s.send_response(200);s.send_header('Access-Control-Allow-Origin','*');s.end_headers()
    def log_message(s,*a):pass
http.server.HTTPServer(('127.0.0.1',7199),H).serve_forever()
