"use strict";
(() => {
 const status=document.getElementById("ad-status");
 const disabled=()=>document.cookie.split(/;\s*/).includes("ap_ads=off");
 function update(){
   status.textContent=disabled()?"ArenaPass ads are off in this browser.":"This browser uses the site default.";
 }
 for(const button of document.querySelectorAll("[data-choice]")){
   button.addEventListener("click",()=>{
     const off=button.dataset.choice==="off";
     document.cookie="ap_ads="+(off?"off":"")+"; Path=/; SameSite=Lax; Max-Age="+(off?15552000:0)+(location.protocol==="https:"?"; Secure":"");
     update();
     if(disabled()!==off)status.textContent="Preference could not be saved. Check your browser’s cookie permissions.";
   });
 }
 update();
 window.addEventListener("pageshow",update);
})();
