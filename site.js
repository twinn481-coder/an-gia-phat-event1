const menuButton = document.querySelector(".menu-button");
const nav = document.querySelector(".nav");
menuButton?.addEventListener("click", () => {
  const open = nav.classList.toggle("open");
  menuButton.setAttribute("aria-expanded", String(open));
});
nav?.querySelectorAll("a").forEach((link) => link.addEventListener("click", () => {
  nav.classList.remove("open");
  menuButton?.setAttribute("aria-expanded", "false");
}));

const albumPhotos = [...document.querySelectorAll(".album-photo")];
if (albumPhotos.length) {
  const box = document.createElement("div"); box.className = "lightbox"; box.hidden = true;
  box.innerHTML = '<button class="lightbox-close" aria-label="??ng">?</button><button class="lightbox-prev" aria-label="?nh tr??c">?</button><img alt=""><button class="lightbox-next" aria-label="?nh ti?p theo">?</button>';
  document.body.append(box); const large = box.querySelector("img"); let current = 0;
  const show = (i) => { current = (i + albumPhotos.length) % albumPhotos.length; large.src = albumPhotos[current].href; large.alt = albumPhotos[current].querySelector("img").alt; box.hidden = false; document.body.style.overflow = "hidden"; };
  const close = () => { box.hidden = true; large.removeAttribute("src"); document.body.style.overflow = ""; };
  albumPhotos.forEach((a,i) => a.addEventListener("click", e => { e.preventDefault(); show(i); }));
  box.querySelector(".lightbox-close").addEventListener("click",close); box.querySelector(".lightbox-prev").addEventListener("click",()=>show(current-1)); box.querySelector(".lightbox-next").addEventListener("click",()=>show(current+1));
  box.addEventListener("click",e=>{if(e.target===box)close();}); document.addEventListener("keydown",e=>{if(box.hidden)return;if(e.key==="Escape")close();if(e.key==="ArrowLeft")show(current-1);if(e.key==="ArrowRight")show(current+1);});
}
