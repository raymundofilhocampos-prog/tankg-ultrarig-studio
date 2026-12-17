const { app, BrowserWindow } = require("electron");
app.commandLine.appendSwitch("enable-web-bluetooth");
app.whenReady().then(() => {
  const win = new BrowserWindow({
    width: 480, height: 820, title: "Tank-G UltraRig Studio",
    autoHideMenuBar: true, backgroundColor: "#0f0f13",
    webPreferences: { nodeIntegration: false, contextIsolation: true }
  });
  win.webContents.on("select-bluetooth-device", (event, deviceList, callback) => {
    event.preventDefault();
    const tank = deviceList.find(d => d.deviceName && d.deviceName.toLowerCase().includes("tank"));
    callback(tank ? tank.deviceId : (deviceList[0] ? deviceList[0].deviceId : ""));
  });
  win.loadFile("index.html");
});
app.on("window-all-closed", () => app.quit());