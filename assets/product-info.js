/* eslint-disable no-param-reassign */
/* eslint-disable class-methods-use-this */
if (!customElements.get('product-info')) {
  customElements.define(
    'product-info',
    class ProductInfo extends HTMLElement {
      quantityInput = undefined;

      quantityForm = undefined;

      onVariantChangeUnsubscriber = undefined;

      cartUpdateUnsubscriber = undefined;

      abortController = undefined;

      pendingRequestUrl = null;

      preProcessHtmlCallbacks = [];

      postProcessHtmlCallbacks = [];

      constructor() {
        super();
        this.threshold = this.getAttribute('new-threshold-days');
        this.thresholdPercentage = this.getAttribute('threshold-percentage');
        this.createdAt = this.getAttribute('created-at');
        this.product = JSON.parse(this.querySelector('#p-data').innerHTML);
        this.quantityInput = this.querySelector('.quantity__input');
        this.metafields = JSON.parse(document.querySelector('#variant-metafields').textContent);
      }

      connectedCallback() {
        this.initializeProductSwapUtility();

        this.onVariantChangeUnsubscriber = subscribe(
          PUB_SUB_EVENTS.optionValueSelectionChange,
          this.handleOptionValueChange.bind(this)
        );

        this.initQuantityHandlers();
        this.dispatchEvent(new CustomEvent('product-info:loaded', { bubbles: true }));

        this.initSwiper();
        // this.handleBadge();
        this.handleStickyAddToCart();
        this.handleOptionsMenu();
        this.handleRadioChange();
        this.handleSeeMoreOptionsButton();
        this.handleTableChange();
        this.changeTable();
      }

      getMetafieldValue(metafields, variantId, field, rowIndex, selectedField) {
        if (
          metafields[variantId] &&
          metafields[variantId][field] &&
          metafields[variantId][field][selectedField] &&
          metafields[variantId][field][selectedField][rowIndex]
        ) {
          return metafields[variantId][field][selectedField][rowIndex];
        }
        return '-';
      }

      getMetafieldKey(metafields, variantId, field, rowIndex) {
        if (
          metafields[variantId] &&
          metafields[variantId][field] &&
          metafields[variantId][field].keys &&
          metafields[variantId][field].keys[rowIndex]
        ) {
          return metafields[variantId][field].keys[rowIndex];
        }
        return '';
      }

      updateTable({ table, variant, type, selectedCol }) {
        if (!selectedCol) return;

        // Destructure to get the selected columns
        const { [type]: cols } = this.metafields[variant.id];

        if (!table || !cols) return;

        // Clear existing table content
        table.innerHTML = '';

        // Check if there are col1 values
        if (!cols.col1 || cols.col1.length === 0) {
          table.style.display = 'none';
          return;
        }

        // Create a table body element
        const tbody = document.createElement('tbody');

        // Loop through the rows of col1 and the selected col to populate the table
        cols.col1.forEach((col1Value, index) => {
          // Create a new row
          const row = document.createElement('tr');

          // Create and populate the first cell with col1 value
          const col1Cell = document.createElement('td');
          col1Cell.innerHTML = col1Value;
          row.appendChild(col1Cell);

          // Create and populate the second cell with the selected column value
          const selectedColCell = document.createElement('td');
          selectedColCell.innerHTML = cols[selectedCol][index] || ''; // Fallback if the index is out of range
          row.appendChild(selectedColCell);

          // Append the row to the table body
          tbody.appendChild(row);
        });

        // Append the populated tbody to the table
        table.appendChild(tbody);

        // Show the table
        table.style.display = 'table';
      }

      updateFootnote(footNoteElem, variantId, prefix) {
        if (footNoteElem) {
          const key = `${prefix}FootNote`;
          let footnoteContent = '';

          // Check if the prefix is "aminosaeurenprofil" and set specific content
          if (prefix === 'aminosaeurenprofil') {
            footnoteContent = `
              <strong><sup>1</sup></strong> Das Aminosäurenprofil bezieht sich auf die enthaltenen Proteine im Produkt.<br>
              <strong><sup>2</sup></strong> Verzweigtkettige Aminosäuren<br>
              <strong><sup>3</sup></strong> Essentielle Aminosäuren<br><br>
              Das Aminosäurenprofil bezieht sich auf die enthaltenen Proteine im Produkt.
              <br><br>
            `;
          } else {
            // Otherwise, use the existing metafield content with newline replaced by <br>
            footnoteContent = this.metafields[variantId][key]?.replace(/\n/g, '<br>') || '';
          }

          // Update the innerHTML and toggle display based on content
          footNoteElem.innerHTML = footnoteContent;
          footNoteElem.style.display = footnoteContent ? 'block' : 'none';
        }
      }

      updateZutaten(zutatenElems, metafields, variantId) {
        zutatenElems.forEach((zutatenElem) => {
          const zutatenTitleElem = zutatenElem.previousElementSibling;
          if (zutatenTitleElem && zutatenTitleElem.classList.contains('js-zutaten-title')) {
            const zutatenContent = metafields[variantId].zutaten || '';
            // eslint-disable-next-line no-param-reassign
            zutatenElem.innerHTML = zutatenContent;
            zutatenTitleElem.style.display = zutatenContent ? 'block' : 'none';
          }
        });
      }

      stripNumbersAndAddPortion(optionText, optionTexts) {
        let strippedText = optionText.replace(/\d+$/, '').trim();
        if (optionTexts.has(strippedText)) {
          strippedText += ' / Portion';
        }
        return strippedText;
      }

      populateSelectOptions({ selectElement, variantId, type }) {
        const { [type]: options } = this.metafields[variantId];
        selectElement.innerHTML = ''; // Clear existing options

        const optionTexts = new Set();
        let hasOptions = false;

        Object.keys(options).forEach((key) => {
          const value = options[key];

          // Check if the key is not 'col1', and value is an array with at least one element
          if (key !== 'col1' && Array.isArray(value) && value.length > 0) {
            const option = document.createElement('option');
            option.value = key;
            option.textContent = this.stripNumbersAndAddPortion(value[0] || '', optionTexts);

            selectElement.appendChild(option);
            optionTexts.add(option.textContent);
            hasOptions = true;
          }
        });

        // Show or hide the select element based on whether there are options
        selectElement.style.display = hasOptions ? 'block' : 'none';
      }

      getFirstNonEmptyArrayKey(metafields, variantId, typ) {
        const options = metafields[variantId]?.[typ];

        // Check if options exist
        if (!options) return null;

        // Find the first key that is not 'col1' and has a value which is a non-empty array
        const key = Object.keys(options).find(
          (key) => key !== 'col1' && Array.isArray(options[key]) && options[key].length > 0
        );

        return key || null; // Return the key if found, otherwise return null
      }

      checkIfTableHasData(metafields, variantId, type) {
        const cols = metafields[variantId][type];
        return cols.col1 && cols.col1.length > 0;
      }

      changeTable() {
        const variant = this.getSelectedVariant(this) || { id: Object.keys(this.metafields)[0] };

        const nährwertSelects = document.querySelectorAll('.js-nährwerte-select');
        const nährwertTables = document.querySelectorAll('.js-nährwerte-table');
        const nährwerteFootNotes = document.querySelectorAll('.js-nährwerte-foot-note');
        const inhaltsstoffeSelects = document.querySelectorAll('.js-inhaltsstoffe-select');
        const inhaltsstoffeTables = document.querySelectorAll('.js-inhaltsstoffe-table');
        const inhaltsstoffeFootNotes = document.querySelectorAll('.js-inhaltsstoffe-foot-note');
        const aminosärenProfilTables = document.querySelectorAll('.js-aminosäurenprofil-table');
        const aminosäurenProdilFootNotes = document.querySelectorAll('.js-aminosäurenprofil-foot-note');

        this.updateZutaten(document.querySelectorAll('.js-zutaten'), this.metafields, variant.id);
        nährwertSelects.forEach((select) => {
          this.populateSelectOptions({ selectElement: select, variantId: variant.id, type: 'naehrwerte' });
        });
        nährwertTables.forEach((table) => {
          this.updateTable({
            table,
            variant,
            type: 'naehrwerte',
            selectedCol: this.getFirstNonEmptyArrayKey(this.metafields, variant.id, 'naehrwerte'),
          });
        });
        nährwerteFootNotes.forEach((footNote) => {
          this.updateFootnote(footNote, variant.id, 'naehrwerte');
        });
        inhaltsstoffeSelects.forEach((select) => {
          this.populateSelectOptions({ selectElement: select, variantId: variant.id, type: 'inhaltsstoffe' });
        });
        inhaltsstoffeTables.forEach((table) => {
          this.updateTable({
            table,
            variant,
            type: 'inhaltsstoffe',
            selectedCol: this.getFirstNonEmptyArrayKey(this.metafields, variant.id, 'inhaltsstoffe'),
          });
        });
        inhaltsstoffeFootNotes.forEach((footNote) => {
          this.updateFootnote(footNote, variant.id, 'inhaltsstoffe');
        });
        aminosärenProfilTables.forEach((table) => {
          this.updateTable({ table, variant, type: 'aminosaeurenprofil', selectedCol: 'col2' });
        });

        if (this.checkIfTableHasData(this.metafields, variant.id, 'aminosaeurenprofil')) {
          aminosäurenProdilFootNotes.forEach((footNote) => {
            this.updateFootnote(footNote, variant.id, 'aminosaeurenprofil');
          });
        }
      }

      handleTableChange() {
        const nährwertSelects = document.querySelectorAll('.js-nährwerte-select');
        const inhaltsstoffeSelects = document.querySelectorAll('.js-inhaltsstoffe-select');

        nährwertSelects.forEach((select) => {
          select.addEventListener('change', () => {
            const table = select.nextElementSibling;
            const variant = this.getSelectedVariant(this) || { id: Object.keys(this.metafields)[0] };
            const selectedCol = select.value;
            this.updateTable({ table, variant, type: 'naehrwerte', selectedCol });
          });
        });

        inhaltsstoffeSelects.forEach((select) => {
          select.addEventListener('change', () => {
            const table = select.nextElementSibling;
            const variant = this.getSelectedVariant(this) || { id: Object.keys(this.metafields)[0] };
            const selectedCol = select.value;
            this.updateTable({ table, variant, type: 'inhaltsstoffe', selectedCol });
          });
        });
      }

      handleStickyAddToCart() {
        const addToCartButton = document.querySelector('.product__info-wrapper .btn_cta');
        const stickyAddToCart = document.querySelector('.sticky_atc--wrapper');

        if (!addToCartButton) {
          console.error('Add to Cart button not found.');
          return;
        }

        if (!stickyAddToCart) {
          console.error('Sticky Add to Cart wrapper not found.');
          return;
        }

        let lastScrollY = window.scrollY;

        const observerOptions = {
          root: null, // Use the viewport as the root
          rootMargin: '0px',
          threshold: 0, // Trigger when any part of the target intersects
        };

        const observerCallback = (entries) => {
          entries.forEach((entry) => {
            if (entry.isIntersecting) {
              stickyAddToCart.classList.remove('open');
            } else if (window.scrollY > entry.boundingClientRect.bottom + window.scrollY) {
              stickyAddToCart.classList.add('open');
            }
          });
        };

        const observer = new IntersectionObserver(observerCallback, observerOptions);
        observer.observe(addToCartButton);

        window.addEventListener('scroll', () => {
          const { scrollHeight } = document.documentElement;
          const footerHeight = document.querySelector('.footer-custom__container').offsetHeight;
          const scrollTop = window.scrollY;
          const clientHeight = window.innerHeight;

          const isBottom = scrollTop + clientHeight >= scrollHeight - footerHeight - 1;
          const isScrollingUp = scrollTop < lastScrollY;

          if (isBottom) {
            stickyAddToCart.classList.remove('open');
          } else if (isScrollingUp) {
            // Only show sticky button if we are past the original addToCartButton
            const rect = addToCartButton.getBoundingClientRect();
            if (rect.bottom < 0) {
              stickyAddToCart.classList.add('open');
            }
          } else {
            // Check if the original button is visible to hide sticky button
            const rect = addToCartButton.getBoundingClientRect();
            if (rect.bottom > 0) {
              stickyAddToCart.classList.remove('open');
            }
          }

          lastScrollY = scrollTop;
        });
      }

      handleRadioChange() {
        this.querySelectorAll('.option-row input[type="radio"]').forEach((input) => {
          input.addEventListener('change', (event) => {
            // Find the current clicked input element
            const currentInput = event.target;

            // Remove 'active-choice' class from all labels
            this.querySelectorAll('.option-row label').forEach((label) => {
              label.classList.remove('active-choice');
            });

            // Add 'active-choice' class to the label associated with the clicked input
            const associatedLabel = document.querySelector(`label[for="${currentInput.id}"]`);
            if (associatedLabel) {
              associatedLabel.classList.add('active-choice');
            }
          });
        });
      }

      handleSeeMoreOptionsButton() {
        const seeMoreBtn = this.querySelector('.options-rows__see-more-btn');
        if (seeMoreBtn) {
          seeMoreBtn.addEventListener('click', () => {
            const optionsRows = this.querySelector('.product-form__input.option-rows');
            optionsRows.style.overflowY = 'auto';
            seeMoreBtn.style.display = 'none';
          });
        }
      }

      handleOptionsMenu() {
        const optionsButton = this.querySelector('.atc-mobile__option-selection');
        const overlayOptions = this.querySelector('.atc-mobile__options-overlay');
        const closeButton = this.querySelector('.atc-mobile__options-close-icon');
        const optionsWrapper = this.querySelector('.atc-mobile__options-wrapper');

        // open options menu
        if (optionsButton && optionsWrapper) {
          optionsButton.addEventListener('click', () => {
            optionsWrapper.classList.add('atc-mobile__options--open');
            document.body.classList.add('overflow-hidden');
          });
        }

        // close options menu
        if (overlayOptions && closeButton && optionsWrapper) {
          [overlayOptions, closeButton].forEach((closeElement) => {
            closeElement.addEventListener('click', (event) => {
              event.stopPropagation(); // Prevent the event from propagating to optionsButton
              optionsWrapper.classList.remove('atc-mobile__options--open');
              document.body.classList.remove('overflow-hidden');
            });
          });
        }
      }

      handleBadge() {
        // Parse the input date string
        const [day, month, year] = this.createdAt.split('/');
        const inputDate = new Date(year, month - 1, day);

        // Get the current date
        const currentDate = new Date();

        // Calculate the difference in time
        const timeDifference = currentDate - inputDate;

        // Convert time difference from milliseconds to days
        const dayDifference = Math.abs(Math.floor(timeDifference / (1000 * 60 * 60 * 24)));
        // eslint-disable-next-line radix
        if (dayDifference <= parseInt(this.threshold)) {
          this.querySelector('.product__image-badge').classList.add('new');
          this.querySelector('.product__image-badge').innerHTML = 'New';
        }
        const compareAtPrice = (this.product.data.compare_at_price / 100).toFixed(2);
        const productPrice = (this.product.data.price / 100).toFixed(2);
        const percentage = 100 - (productPrice / compareAtPrice) * 100;
        // eslint-disable-next-line radix
        if (compareAtPrice != null && percentage >= parseInt(this.thresholdPercentage)) {
          this.querySelector('.product__image-badge').classList.add('sale');
          this.querySelector('.product__image-badge').innerHTML = '%';
        }
      }

      initSwiper() {
        const swiperElement = this.querySelector('.js-mobile-swiper');
        if (!swiperElement) return; // Ensure the swiper element exists

        // eslint-disable-next-line no-new, no-undef
        this.swiper = new Swiper(swiperElement, {
          slidesPerView: '1',
          pagination: {
            el: this.querySelector('.swiper-pagination'),
            dynamicBullets: true,
          },
        });
      }

      addPreProcessCallback(callback) {
        this.preProcessHtmlCallbacks.push(callback);
      }

      initQuantityHandlers() {
        if (!this.quantityInput) return;

        this.quantityForm = this.querySelector('.product-form__quantity');
        if (!this.quantityForm) return;

        this.setQuantityBoundries();
        if (!this.dataset.originalSection) {
          this.cartUpdateUnsubscriber = subscribe(PUB_SUB_EVENTS.cartUpdate, this.fetchQuantityRules.bind(this));
        }
      }

      disconnectedCallback() {
        this.onVariantChangeUnsubscriber();
        this.cartUpdateUnsubscriber?.();
        if (this.swiper) {
          this.swiper.destroy(true, true); // Destroy Swiper instance on disconnect
        }
      }

      initializeProductSwapUtility() {
        this.preProcessHtmlCallbacks.push((html) =>
          html.querySelectorAll('.scroll-trigger').forEach((element) => element.classList.add('scroll-trigger--cancel'))
        );
        this.postProcessHtmlCallbacks.push((newNode) => {
          window?.Shopify?.PaymentButton?.init();
          window?.ProductModel?.loadShopifyXR();
        });
      }

      handleOptionValueChange({ data: { event, target, selectedOptionValues } }) {
        if (!this.contains(event.target)) return;
        this.resetProductFormState();
        const productUrl = target.dataset.productUrl || this.pendingRequestUrl || this.dataset.url;
        this.pendingRequestUrl = productUrl;
        const shouldSwapProduct = this.dataset.url !== productUrl;
        const shouldFetchFullPage = this.dataset.updateUrl === 'true' && shouldSwapProduct;
        this.renderProductInfo({
          requestUrl: this.buildRequestUrlWithParams(productUrl, selectedOptionValues, shouldFetchFullPage),
          targetId: target.id,
          callback: shouldSwapProduct
            ? this.handleSwapProduct(productUrl, shouldFetchFullPage)
            : this.handleUpdateProductInfo(productUrl),
        });

        setTimeout(() => {
          this.changeTable();
        }, 2000);
      }

      resetProductFormState() {
        const productForms = this.productForm;
        productForms.forEach((pf) => {
          pf?.toggleSubmitButton(true);
          pf?.handleErrorMessage();
        });
      }

      handleSwapProduct(productUrl, updateFullPage) {
        return (html) => {
          this.productModal?.remove();

          const selector = updateFullPage ? "product-info[id^='MainProduct']" : 'product-info';
          const variant = this.getSelectedVariant(html.querySelector(selector));
          this.updateURL(productUrl, variant?.id);

          if (updateFullPage) {
            document.querySelector('head title').innerHTML = html.querySelector('head title').innerHTML;

            HTMLUpdateUtility.viewTransition(
              document.querySelector('main'),
              html.querySelector('main'),
              this.preProcessHtmlCallbacks,
              this.postProcessHtmlCallbacks
            );
          } else {
            HTMLUpdateUtility.viewTransition(
              this,
              html.querySelector('product-info'),
              this.preProcessHtmlCallbacks,
              this.postProcessHtmlCallbacks
            );
          }
        };
      }

      renderProductInfo({ requestUrl, targetId, callback }) {
        this.abortController?.abort();
        this.abortController = new AbortController();
        fetch(requestUrl, { signal: this.abortController.signal })
          .then((response) => response.text())
          .then((responseText) => {
            this.pendingRequestUrl = null;
            const html = new DOMParser().parseFromString(responseText, 'text/html');
            callback(html);
          })
          .then(() => {
            // set focus to last clicked option value
            document.querySelector(`#${targetId}`)?.focus();
          })
          .catch((error) => {
            if (error.name === 'AbortError') {
              console.log('Fetch aborted by user');
            } else {
              console.error(error);
            }
          });
      }

      getSelectedVariant(productInfoNode) {
        const selectedVariant = productInfoNode.querySelector('variant-selects [data-selected-variant]')?.innerHTML;
        return selectedVariant ? JSON.parse(selectedVariant) : null;
      }

      buildRequestUrlWithParams(url, optionValues, shouldFetchFullPage = false) {
        const params = [];

        !shouldFetchFullPage && params.push(`section_id=${this.sectionId}`);

        if (optionValues.length) {
          params.push(`option_values=${optionValues.join(',')}`);
        }

        return `${url}?${params.join('&')}`;
      }

      updateOptionValues(html) {
        const existingVariantSelects = this.querySelectorAll('variant-selects');
        // Get all new variant-selects from the new HTML content
        const newVariantSelects = html.querySelectorAll('variant-selects');

        // Loop through all elements and replace each one
        existingVariantSelects.forEach((existingVariantSelect, index) => {
          const newVariantSelect = newVariantSelects[index];

          // Replace the old variant-select with the new one using viewTransition
          HTMLUpdateUtility.viewTransition(existingVariantSelect, newVariantSelect, this.preProcessHtmlCallbacks);
        });
        this.handleRadioChange();
        this.handleSeeMoreOptionsButton();
      }

      handleUpdateProductInfo(productUrl) {
        return (html) => {
          const variant = this.getSelectedVariant(html);

          this.pickupAvailability?.update(variant);
          this.updateOptionValues(html);
          this.updateURL(productUrl, variant?.id);
          this.updateVariantInputs(variant?.id);

          if (!variant) {
            this.setUnavailable();
            return;
          }
          this.updateMedia(html, variant?.featured_media?.id);
          const mediaGellery = this.querySelector('media-gallery');
          const updateSourceFromDestination = (id, shouldHide = (source) => false) => {
            const source = html.getElementById(`${id}-${this.sectionId}`);
            const destination = this.querySelector(`#${id}-${this.dataset.section}`);
            if (source && destination) {
              destination.innerHTML = source.innerHTML;
              destination.classList.toggle('hidden', shouldHide(source));
            }
          };
          updateSourceFromDestination('Price');
          updateSourceFromDestination('Weight');
          updateSourceFromDestination('Offer');
          updateSourceFromDestination('Preview');
          updateSourceFromDestination('Availability');
          updateSourceFromDestination('Sku', ({ classList }) => classList.contains('hidden'));
          updateSourceFromDestination('Inventory', ({ innerText }) => innerText === '');
          updateSourceFromDestination('Volume');
          updateSourceFromDestination('Price-Per-Item', ({ classList }) => classList.contains('hidden'));

          this.querySelector(`#Quantity-Rules-${this.dataset.section}`)?.classList.remove('hidden');
          this.querySelector(`#Volume-Note-${this.dataset.section}`)?.classList.remove('hidden');

          this.productForm.forEach((pf) => {
            pf?.toggleSubmitButton(
              html.getElementById(`ProductSubmitButton-${this.sectionId}`)?.hasAttribute('disabled') ?? true,
              window.variantStrings.soldOut
            );
          });

          publish(PUB_SUB_EVENTS.variantChange, {
            data: {
              sectionId: this.sectionId,
              html,
              variant,
            },
          });
        };
      }

      updateVariantInputs(variantId) {
        this.querySelectorAll(
          `#product-form-${this.dataset.section}, #product-form-installment-${this.dataset.section}`
        ).forEach((productForm) => {
          const input = productForm.querySelector('input[name="id"]');
          input.value = variantId ?? '';
          input.dispatchEvent(new Event('change', { bubbles: true }));
        });
      }

      updateURL(url, variantId) {
        this.querySelector('share-button')?.updateUrl(
          `${window.shopUrl}${url}${variantId ? `?variant=${variantId}` : ''}`
        );

        if (this.dataset.updateUrl === 'false') return;
        window.history.replaceState({}, '', `${url}${variantId ? `?variant=${variantId}` : ''}`);
      }

      setUnavailable() {
        this.productForm.forEach((pf) => {
          pf.toggleSubmitButton(true, window.variantStrings.unavailable);
        });

        const selectors = ['Price', 'Inventory', 'Sku', 'Price-Per-Item', 'Volume-Note', 'Volume', 'Quantity-Rules']
          .map((id) => `#${id}-${this.dataset.section}`)
          .join(', ');
        document.querySelectorAll(selectors).forEach(({ classList }) => classList.add('hidden'));
      }

      updateMedia(html, variantFeaturedMediaId) {
        if (!variantFeaturedMediaId) return;

        const mediaGallerySource = this.querySelector('media-gallery ul');
        const mediaGalleryDestination = html.querySelector(`media-gallery ul`);

        const refreshSourceData = () => {
          if (this.hasAttribute('data-zoom-on-hover')) enableZoomOnHover(2);
          const mediaGallerySourceItems = Array.from(mediaGallerySource.querySelectorAll('li[data-media-id]'));
          const sourceSet = new Set(mediaGallerySourceItems.map((item) => item.dataset.mediaId));
          const sourceMap = new Map(
            mediaGallerySourceItems.map((item, index) => [item.dataset.mediaId, { item, index }])
          );
          return [mediaGallerySourceItems, sourceSet, sourceMap];
        };

        if (mediaGallerySource && mediaGalleryDestination) {
          let [mediaGallerySourceItems, sourceSet, sourceMap] = refreshSourceData();
          const mediaGalleryDestinationItems = Array.from(
            mediaGalleryDestination.querySelectorAll('li[data-media-id]')
          );
          const destinationSet = new Set(mediaGalleryDestinationItems.map(({ dataset }) => dataset.mediaId));
          let shouldRefresh = false;

          // add items from new data not present in DOM
          for (let i = mediaGalleryDestinationItems.length - 1; i >= 0; i--) {
            if (!sourceSet.has(mediaGalleryDestinationItems[i].dataset.mediaId)) {
              mediaGallerySource.prepend(mediaGalleryDestinationItems[i]);
              shouldRefresh = true;
            }
          }

          // remove items from DOM not present in new data
          for (let i = 0; i < mediaGallerySourceItems.length; i++) {
            if (!destinationSet.has(mediaGallerySourceItems[i].dataset.mediaId)) {
              mediaGallerySourceItems[i].remove();
              shouldRefresh = true;
            }
          }

          // refresh
          if (shouldRefresh) [mediaGallerySourceItems, sourceSet, sourceMap] = refreshSourceData();

          // if media galleries don't match, sort to match new data order
          mediaGalleryDestinationItems.forEach((destinationItem, destinationIndex) => {
            const sourceData = sourceMap.get(destinationItem.dataset.mediaId);

            if (sourceData && sourceData.index !== destinationIndex) {
              mediaGallerySource.insertBefore(
                sourceData.item,
                mediaGallerySource.querySelector(`li:nth-of-type(${destinationIndex + 1})`)
              );

              // refresh source now that it has been modified
              [mediaGallerySourceItems, sourceSet, sourceMap] = refreshSourceData();
            }
          });
        }

        // set featured media as active in the media gallery
        this.querySelector(`media-gallery`)?.setActiveMedia?.(
          `${this.dataset.section}-${variantFeaturedMediaId}`,
          true
        );

        // update media modal
        const modalContent = this.productModal?.querySelector(`.product-media-modal__content`);
        const newModalContent = html.querySelector(`product-modal .product-media-modal__content`);
        if (modalContent && newModalContent) modalContent.innerHTML = newModalContent.innerHTML;
      }

      setQuantityBoundries() {
        const data = {
          cartQuantity: this.quantityInput.dataset.cartQuantity ? parseInt(this.quantityInput.dataset.cartQuantity) : 0,
          min: this.quantityInput.dataset.min ? parseInt(this.quantityInput.dataset.min) : 1,
          max: this.quantityInput.dataset.max ? parseInt(this.quantityInput.dataset.max) : null,
          step: this.quantityInput.step ? parseInt(this.quantityInput.step) : 1,
        };

        let { min } = data;
        const max = data.max === null ? data.max : data.max - data.cartQuantity;
        if (max !== null) min = Math.min(min, max);
        if (data.cartQuantity >= data.min) min = Math.min(min, data.step);

        this.quantityInput.min = min;

        if (max) {
          this.quantityInput.max = max;
        } else {
          this.quantityInput.removeAttribute('max');
        }
        this.quantityInput.value = min;

        publish(PUB_SUB_EVENTS.quantityUpdate, undefined);
      }

      fetchQuantityRules() {
        const currentVariantId = this.productForm[0].variantIdInput?.value;
        if (!currentVariantId) return;
        this.querySelector('.quantity__rules-cart .loading__spinner').classList.remove('hidden');
        fetch(`${this.dataset.url}?variant=${currentVariantId}&section_id=${this.dataset.section}`)
          .then((response) => response.text())
          .then((responseText) => {
            const html = new DOMParser().parseFromString(responseText, 'text/html');
          })
          .catch((e) => console.error(e))
          .finally(() => this.querySelector('.quantity__rules-cart .loading__spinner').classList.add('hidden'));
      }

      get productForm() {
        return this.querySelectorAll(`product-form`);
      }

      get productModal() {
        return document.querySelector(`#ProductModal-${this.dataset.section}`);
      }

      get pickupAvailability() {
        return this.querySelector(`pickup-availability`);
      }

      get variantSelectors() {
        return this.querySelector('variant-selects');
      }

      get relatedProducts() {
        const relatedProductsSectionId = SectionId.getIdForSection(
          SectionId.parseId(this.sectionId),
          'related-products'
        );
        return document.querySelector(`product-recommendations[data-section-id^="${relatedProductsSectionId}"]`);
      }

      get quickOrderList() {
        const quickOrderListSectionId = SectionId.getIdForSection(
          SectionId.parseId(this.sectionId),
          'quick_order_list'
        );
        return document.querySelector(`quick-order-list[data-id^="${quickOrderListSectionId}"]`);
      }

      get sectionId() {
        return this.dataset.originalSection || this.dataset.section;
      }
    }
  );
}
