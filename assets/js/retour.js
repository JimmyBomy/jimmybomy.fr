(function(){var a=document.getElementById("back"),r,p="";if(!a)return;try{r=new URL(document.referrer)}catch(e){r=null}
var same=r&&r.origin===location.origin;if(same)p=r.pathname;
if(same&&/^\/(en\/)?bomyos\//.test(p)){a.href=p+"#projets";a.textContent="‹ BomyOS"}
else if(a.hasAttribute("data-en")&&same&&/^\/en\//.test(p)){a.href="/en/#perso";a.textContent="‹ Home"}
a.addEventListener("click",function(e){if(same&&history.length>1){e.preventDefault();history.back()}});})();
