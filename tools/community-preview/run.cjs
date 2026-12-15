// Isolated in-memory provider + Vite. No .env, external DB or production writes.
const {spawn}=require('node:child_process');
const path=require('node:path');
const {start}=require('./provider.cjs');
const {Server}=require('socket.io');
let fixture,vite,io,stopping=false;
async function stop(){if(stopping)return;stopping=true;vite?.kill();if(io)await new Promise(r=>io.close(r));if(fixture?.server.listening)await new Promise(r=>fixture.server.close(r));}
(async()=>{
 try{
 fixture=await start();io=new Server(fixture.server,{cors:{origin:'http://localhost:5173'}});const rooms=new Map();
 function leave(socket){const id=socket.data.trackId,room=rooms.get(id);socket.data.trackId=null;if(!room?.members.delete(socket.id))return;socket.leave('track:'+id);if(!room.members.size)rooms.delete(id);else io.to('track:'+id).emit('listeners:count',{trackId:id,epoch:room.epoch,seq:++room.seq,count:room.members.size});}
 io.on('connection',socket=>{
 socket.on('track:join',({trackId},ack)=>{if(socket.data.trackId!==trackId)leave(socket);if(!rooms.has(trackId))rooms.set(trackId,{epoch:crypto.randomUUID(),seq:0,members:new Set()});const room=rooms.get(trackId);socket.data.trackId=trackId;if(!room.members.has(socket.id)){room.members.add(socket.id);socket.join('track:'+trackId);io.to('track:'+trackId).emit('listeners:count',{trackId,epoch:room.epoch,seq:++room.seq,count:room.members.size});}ack({ok:true,data:{trackId,epoch:room.epoch,listenersCount:room.members.size,likesCount:8,listenersSeq:room.seq,likesSeq:0}});});
 socket.on('track:leave',({trackId},ack)=>{leave(socket);ack({ok:true,data:{trackId,left:true}});});socket.on('disconnect',()=>leave(socket));
 });
 vite=spawn(process.execPath,['node_modules/vite/bin/vite.js','--host','localhost','--port','5173','--strictPort'],{cwd:path.resolve(__dirname,'../..'),env:{...process.env,VITE_API_BASE_URL:'http://localhost:5192',VITE_COMMUNITY_PREVIEW:'1'},stdio:'inherit',windowsHide:true});
 vite.on('exit',()=>{void stop();});process.once('SIGINT',()=>{void stop();});process.once('SIGTERM',()=>{void stop();});
 console.log('LOCAL COMMUNITY PREVIEW: http://localhost:5173/#/my-tracks');
 console.log('Use any local username + a password of 8+ characters. Data lives only in this process.');
 }catch(error){console.error(error.message);process.exitCode=1;await stop();}
})();
