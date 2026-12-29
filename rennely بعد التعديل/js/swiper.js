if (document.querySelector(".slide-swp")) {
  const hero = new Swiper(".slide-swp", {
    loop: true,
    autoplay: window.matchMedia("(prefers-reduced-motion: reduce)").matches
      ? false
      : { delay: 4500, pauseOnMouseEnter: true, disableOnInteraction: false },
    pagination: {
      el: ".swiper-pagination",
      clickable: true
    }
  });
} 
function startProductSliders() {
  document.querySelectorAll(".slide").forEach(section => {
    const hasBanner = section.querySelector(".with_banner");

    new Swiper(section.querySelector(".swiper"), {
      slidesPerView: 2,
      spaceBetween: 12,
      rewind: true,
      navigation: {
        prevEl: section.querySelector(".prev"),
        nextEl: section.querySelector(".next")
      },
      breakpoints: {
        620:  { slidesPerView: 3, spaceBetween: 16 },
        900:  { slidesPerView: hasBanner ? 3 : 4, spaceBetween: 18 },
        1150: { slidesPerView: hasBanner ? 4 : 5, spaceBetween: 20 }
      }
    });
  });
}
