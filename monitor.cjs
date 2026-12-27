const channel = new BroadcastChannel("inktrail-monitor");
const canvas = document.createElement("canvas"),
  ctx = canvas.getContext("bitmaprenderer");
channel.onmessage = ({ data }) => {
  if (!(data instanceof ImageBitmap)) return;
  if (!canvas.isConnected) document.body.replaceChildren(canvas);
  if (canvas.width !== data.width) canvas.width = data.width;
  if (canvas.height !== data.height) canvas.height = data.height;
  ctx.transferFromImageBitmap(data);
};
setInterval(() => channel.postMessage("watch"), 800);
channel.postMessage("watch");
