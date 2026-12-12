const {contextBridge,ipcRenderer}=require("electron");

contextBridge.exposeInMainWorld("installer",{
 chooseFolder:()=>ipcRenderer.invoke("choose-folder"),
 install:folder=>ipcRenderer.invoke("install",folder),
 onFinished:callback=>ipcRenderer.on("install-finished",callback),
 close:()=>ipcRenderer.send("close-installer")
});
