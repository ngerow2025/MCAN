import mcan
import python_proto.RL_AMK_Actual_1_pb2 as msg
import struct

class Frontend:
    def __init__(self, mcan_instance, ws_server):
        self.mcan = mcan_instance
        self.ws_server = ws_server


    def process_packet_frontend(self, packet):

        
        #pack bus into 1 byte unsigned int
        #id into 2 byte unsigned int
        #ts into 8 byte unsigned int
        #the rest of the data
        if packet["id"] == 2 or packet["id"] == 3 or packet["id"] == 7 or packet["id"] == 15:
            if not self.mcan.can_decode(packet) is None:
                raise ValueError("ignored packet is now decodable")
            return #right now these packets are not in the dbc files so ignore them
        
        # header = struct.pack("<BBQ", packet["bus"], packet["id"], packet["ts"])
        header = struct.pack("<BHQ", packet["bus"], packet["id"], int(packet["ts"]))
        payload = packet["data"]

        self.ws_server.send_packet(header + payload)
        
import asyncio
import threading
import websockets

class WebSocketServer:
    def __init__(self, host="localhost", port=8765):
        self.host = host
        self.port = port
        self.connected_clients = set()
        self.loop = asyncio.new_event_loop()
        self.thread = None

    async def _handler(self, websocket):
        self.connected_clients.add(websocket)
        try:
            async for message in websocket:
                print(f"Received from client: {message}")
        except websockets.exceptions.ConnectionClosed:
            pass
        finally:
            self.connected_clients.discard(websocket)

    async def _safe_send(self, ws, data: bytes):
        try:
            await ws.send(data)
        except Exception as e:
            print(f"Error sending to client {ws.remote_address}: {e}")
            self.connected_clients.discard(ws)
            try:
                await ws.close()
            except Exception:
                pass  # ignore if already closed

    async def _broadcast(self, data: bytes):
        if self.connected_clients:
            await asyncio.gather(
                *[self._safe_send(ws, data) for ws in list(self.connected_clients)],
                return_exceptions=True
            )

    def send_packet(self, data: bytes):
        asyncio.run_coroutine_threadsafe(self._broadcast(data), self.loop)

    def _run_loop(self):
        asyncio.set_event_loop(self.loop)
        self.loop.run_until_complete(self._start_server())
        self.loop.run_forever()

    async def _start_server(self):
        server = await websockets.serve(self._handler, self.host, self.port)
        print(f"WebSocket server started at ws://{self.host}:{self.port}")
        return server

    def start(self):
        self.thread = threading.Thread(target=self._run_loop, daemon=True)
        self.thread.start()
