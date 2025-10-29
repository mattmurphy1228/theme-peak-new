if (!customElements.get('testimonials-slider')) {
  customElements.define(
    'testimonials-slider',
    class TestimonialsSliderComponent extends HTMLElement {
      constructor() {
        super();
        this.init();
      }

      init() {
        document.addEventListener('DOMContentLoaded', () => {
          this.initSwiper();
          this.handleRenderingCardsContent();
        });
      }

 

      initSwiper() {
        const swiperElement = this.querySelector('.mySwiper');
        if (!swiperElement) return; // Ensure the swiper element exists

        // eslint-disable-next-line no-new, no-undef
        this.swiper = new Swiper(swiperElement, {
          slidesPerView: 4, // Default to 4 slides per view
          slidesPerGroup: 4, // Move 4 slides at a time
          pagination: {
            el: this.querySelector('.swiper-pagination'),
            dynamicBullets: true,
          },
          navigation: {
            nextEl: this.querySelector('.swiper-button-next'),
            prevEl: this.querySelector('.swiper-button-prev'),
          },
          breakpoints: {
            960: {
              slidesPerView: 4,
              slidesPerGroup: 4,
            },
            0: {
              slidesPerView: 'auto',
              slidesPerGroup: 1,
            },
          },
        });
      }

      handleRenderingCardsContent() {
        const cards = this.querySelectorAll('.testimonials-slider__card');
        const testimonialsContent = this.querySelectorAll('.testimonials-slider__rendered-content-container');
        cards.forEach((card, index) => {
          card.addEventListener('click', () => {
            cards.forEach((c) => c.classList.remove('testimonials-slider__card--active'));
            testimonialsContent.forEach((t) =>
              t.classList.remove('testimonials-slider__rendered-content-container--active')
            );
            testimonialsContent[index].classList.add('testimonials-slider__rendered-content-container--active');
            card.classList.add('testimonials-slider__card--active');
          });
        });
      }
    }
  );
}
