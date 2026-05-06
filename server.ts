// server.ts
import express from "express";
import { createServer } from "http";
import next from "next";
import { networkInterfaces } from "os";
import { Server } from "socket.io";

const dev = process.env.NODE_ENV !== "production";
const app = next({ dev });
const handle = app.getRequestHandler();

const PORT = process.env.PORT || 3000;
function getNetworkAddresses() {
  const nets = networkInterfaces();
  const addresses: string[] = [];
  
  for (const name of Object.keys(nets)) {
    for (const net of nets[name] || []) {
      // Skip internal (localhost) and non-IPv4 addresses
      if (net.family === 'IPv4' && !net.internal) {
        addresses.push(net.address);
      }
    }
  }
  
  return addresses;
}
app.prepare().then(() => {
  const expressApp = express();
  const server = createServer(expressApp);

  expressApp.use((req, res) => {
    return handle(req, res);
  });

  const io = new Server(server, {
    cors: {
      origin: dev ? "http://localhost:3000" : process.env.NEXT_PUBLIC_APP_URL,
      methods: ["GET", "POST", "PUT", "DELETE", "PATCH"],
      credentials: true,
    },
    path: "/api/socket",
  });

  // Stocker l'instance io globalement
  (global as any).io = io;
  (global as any).socketServer = server;

  io.on("connection", (socket) => {
    console.log(`✅ Client connecté: ${socket.id}`);

    // Rejoindre une room spécifique à l'utilisateur
    socket.on("join-user-room", (userId: string) => {
      const roomName = `user-${userId}`;
      socket.join(roomName);
      console.log(`📡 Socket ${socket.id} joined user room: ${roomName}`);
      socket.emit("joined-room", { room: roomName });
    });

    // Rejoindre une room de rôle
    socket.on("join-role-room", (role: string) => {
      const roomName = `role-${role}`;
      socket.join(roomName);
      console.log(`📡 Socket ${socket.id} joined role room: ${roomName}`);
      socket.emit("joined-room", { room: roomName });
    });

    // Rejoindre une room personnalisée
    socket.on("join-room", (room: string) => {
      socket.join(room);
      console.log(`📡 Socket ${socket.id} joined room: ${room}`);
      socket.emit("joined-room", { room });
    });

    socket.on("join-super-admin-room", () => {
      socket.join("super-admin-room");
      console.log(`📡 Socket ${socket.id} joined super-admin-room`);
    });

    socket.on("disconnect", () => {
      console.log(`❌ Client déconnecté: ${socket.id}`);
    });
  });

  server.listen(PORT, () => {
    console.log(`> Ready on http://localhost:${PORT}`);
    console.log(`> Socket.IO server running on path: /api/socket`);
     if (dev) {
      const networkAddresses = getNetworkAddresses();
      console.log(`\n🌐 Network URLs:`);
      networkAddresses.forEach(address => {
        console.log(`   http://${address}:${PORT}`);
      });
      console.log(`\n📡 Socket.IO server running on path: /api/socket`);
      console.log(`   Socket.IO endpoint: ws://localhost:${PORT}/api/socket`);
      networkAddresses.forEach(address => {
        console.log(`   Socket.IO endpoint: ws://${address}:${PORT}/api/socket`);
      });
      console.log(``); // Empty line for better readability
    } else {
      console.log(`> Socket.IO server running on path: /api/socket`);
    }
  });
});
