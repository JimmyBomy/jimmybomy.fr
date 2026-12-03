(function(){var box=document.getElementById("gframe");if(!box)return;var url=box.getAttribute("data-url");
function frame(){var f=box.querySelector("iframe");if(f)return f;f=document.createElement("iframe");f.src=url;f.title=box.getAttribute("data-title")||"";
  f.setAttribute("allow",box.getAttribute("data-allow")||"fullscreen");f.setAttribute("allowfullscreen","");box.innerHTML="";box.appendChild(f);setTimeout(function(){try{f.focus()}catch(e){}},300);return f;}
document.getElementById("gplay").addEventListener("click",frame);
document.getElementById("gfs").addEventListener("click",function(){var f=frame(),rq=f.requestFullscreen||f.webkitRequestFullscreen;
  if(rq&&(document.fullscreenEnabled||document.webkitFullscreenEnabled)){try{var r=rq.call(f);if(r&&r.catch)r.catch(function(){open(url,"_blank","noopener")});}catch(e){open(url,"_blank","noopener")}}
  else open(url,"_blank","noopener");});
})();
