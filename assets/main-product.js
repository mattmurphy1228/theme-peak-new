(() => {
  let swiperInstance = null;

  const isMobile = () => window.matchMedia('(max-width: 550px)').matches;

  const initializeProductMediaSlider = (element) => {
    // eslint-disable-next-line no-undef
    swiperInstance = new Swiper(element, {
      pagination: {
        el: '.swiper-pagination',
      },
    });
  };

  const destroyProductMediaSlider = () => {
    if (swiperInstance) {
      swiperInstance.destroy(true, true);
      swiperInstance = null;
    }
  };

  const toggleProductMediaSlider = (element) => {
    if (isMobile() && !swiperInstance) {
      initializeProductMediaSlider(element);
    } else if (!isMobile() && swiperInstance) {
      destroyProductMediaSlider();
    }
  };

  const init = () => {
    const productMediaSlider = document.querySelector('.js-product-media-slider');

    if (productMediaSlider) {
      toggleProductMediaSlider(productMediaSlider);
      window.addEventListener('resize', () => toggleProductMediaSlider(productMediaSlider));
    }
  };

  init();
})();
