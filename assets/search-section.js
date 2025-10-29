if (!customElements.get('search-page-component')) {
  customElements.define(
    'search-page-component',
    class SearchPageComponent extends HTMLElement {
      constructor() {
        super();
        this.abortController = new AbortController(); // Initialize abortController here
        //Filter Product Logic
        if (this.querySelector('#products-json')) {
          this.products = JSON.parse(this.querySelector('#products-json').innerHTML);
          this.filters = JSON.parse(this.querySelector('#filters-json').innerHTML);
          const uniqueTags = new Set();
          this.products.forEach((product) => {
            if (product['product'].tags && Array.isArray(product['product'].tags)) {
              product['product'].tags.forEach((tag) => uniqueTags.add(tag));
            }
          });
          this.tags = Array.from(uniqueTags);
          this.handleFilterProductTags();

          //Filters By Search Logic

          //Scroll Behavior Handler
          this.scrollBehaviorHandler();

          //Handle Tab filters
          this.handleTabFilter();

          //HandleSortingFilter
          this.handleSortingFilter();

          //Filter Drawer init
          //Filter Variables
          this._filter_max_price = '';
          Object.defineProperty(this, 'filter_max_price', {
            get: function () {
              return this._filter_max_price;
            },
            set: function (value) {
              const regex = /&filter\.v\.price\.lte=[^&]*/;
              this._filter_max_price = value;
              if (value.length === 0) {
                this.filter_txt = this.filter_txt.replace(regex, '');
              } else {
                if (this.filter_txt.search(regex) !== -1) {
                  // If it exists, replace the existing segment with the new value
                  this.filter_txt = this.filter_txt.replace(regex, '&filter.v.price.lte=' + value);
                } else {
                  // If it does not exist, append the new segment
                  this.filter_txt += '&filter.v.price.lte=' + value;
                }
              }
            },
          });
          this._filter_min_price = '';
          Object.defineProperty(this, 'filter_min_price', {
            get: function () {
              return this._filter_min_price;
            },
            set: function (value) {
              const regex = /&filter\.v\.price\.gte=[^&]*/;
              this._filter_min_price = value;
              if (value.length === 0) {
                this.filter_txt = this.filter_txt.replace(regex, '');
              } else {
                if (this.filter_txt.search(regex) !== -1) {
                  // If it exists, replace the existing segment with the new value
                  this.filter_txt = this.filter_txt.replace(regex, '&filter.v.price.gte=' + value);
                } else {
                  // If it does not exist, append the new segment
                  this.filter_txt += '&filter.v.price.gte=' + value;
                }
              }
            },
          });
          this._filter_txt = '';
          Object.defineProperty(this, 'filter_txt', {
            get: function () {
              return this._filter_txt;
            },
            set: function (value) {
              this._filter_txt = value;
              this.ajaxFilterHandler(value);
            },
          });
          this.initFilterDrawer();

          //Sorting
          this.current_sorting = '';
        }
        //Search Input
        this.current_search = `search?q={{ search.terms}}`;
        this.initInputSearchUI();
      }
      //Search Input Methods

      initInputSearchUI() {
        const input = this.querySelector('.input_search_container input');
        const container = input.closest('.input_search_container');
        let searchResultsContainer = this.querySelector('.search_results_container .main_search_results_container');
        let loop_search = this.querySelector('.loop_search_btn');
        input.addEventListener('focus', () => {
          container.classList.add('focused');
        });

        input.addEventListener('blur', () => {
          container.classList.remove('focused');
        });

        input.addEventListener('click', () => {
          input.value = input.value;
          input.dispatchEvent(new Event('input'));
        });

        //init the value with the query_term
        input.value = `{{ search.terms }}`;
        let debounceTimeout;
        input.addEventListener('input', () => {
          clearTimeout(debounceTimeout);
          debounceTimeout = setTimeout(() => {
            const query = input.value.trim();
            if (query.length > 0) {
              searchResultsContainer.parentElement.style.display = 'flex';
              loop_search.href = `/search?q=${encodeURIComponent(query)}&options%5Bprefix%5D=last`;
              this.getSearchResults(query, searchResultsContainer);
            } else {
              searchResultsContainer.parentElement.style.display = 'none';
            }
          }, 1500); // 1.5 seconds debounce
        });

        let remove_search_btn = this.querySelector('.remove_search_btn');
        remove_search_btn.addEventListener('click', () => {
          input.value = '';
          input.dispatchEvent(new Event('input'));
        });
      }

      getSearchResults(searchTerm, resultsContainer) {
        const queryKey = searchTerm.replace(/\s+/g, '-').toLowerCase();
        this.querySelector('.search_results_container').classList.add('loading');

        fetch(
          `/search/suggest.json?q=${encodeURIComponent(
            searchTerm
          )}&resources[type]=product,page,collection&resources[limit]=4&resources[options][unavailable_products]=last`,
          {
            signal: this.abortController.signal,
          }
        )
          .then((response) => {
            if (!response.ok) {
              throw new Error(response.status);
            }
            return response.json();
          })
          .then((data) => {
            const resultsMarkup = this.buildResultsMarkup(data);
            resultsContainer.innerHTML = resultsMarkup;
            resultsContainer.parentElement.style.display = 'flex';
          })
          .catch((error) => {
            if (error.name === 'AbortError') {
              return;
            }
            console.error('Fetch error:', error);
          })
          .finally(() => {
            this.querySelector('.search_results_container').classList.remove('loading');
          });

        //Remove the results conaitainer when we click anywhere in the document
        document.addEventListener('click', function (event) {
          let searchResultsContainer = document.querySelector(
            '.search_page_container .search_results_container .main_search_results_container'
          );
          // Check if the click is outside the search_results_container
          if (!searchResultsContainer.contains(event.target)) {
            searchResultsContainer.parentElement.style.display = 'none';
          }
        });
      }

      buildResultsMarkup(data) {
        let markup = '<div class="suggestions_search_results">';
        if (data.resources.results.collections && data.resources.results.collections.length > 0) {
          markup +=
            '<div class="suggestions_wrapper"><h2 class="title_search_section">VORSCHLÄGE</h2><div class="links_search_section">';
          data.resources.results.collections.forEach((collection) => {
            markup += `<a href="${collection.url}" class="link_search_item">${collection.title}</a>`;
          });
          markup += '</div></div>';
        }

   

        if (data.resources.results.products.length > 0) {
          markup +=
            '</div><div class="products_suggestions_container"><h2 class="title_search_section">PRODUKTE</h2><div class="links_search_section">';
          data.resources.results.products.forEach((product) => {
            markup += `
                <a href="${product.url}" class="link_search_item">
                  ${
                    product.featured_image
                      ? `<img width="" height="" class="product_img_search" src="${product.featured_image.url}" alt="${product.featured_image.alt}">`
                      : ''
                  }
                  <span>${product.title}</span>
                </a>
              `;
          });
        }
        markup += '</div></div>';

        return markup;
      }

      //Filter
      initFilterDrawer() {
        //Drawer Filter handlers

        this.maxPrice = Math.max(
          ...this.products.flatMap((product) =>
            product['product'].variants.map((variant) => (variant.price / 100).toFixed(2))
          )
        );
        this.currency = `{{ 0 | money }}`[0];
        this.optionsList = this.extractOptions(this.products);
        //Filter Functions
        this.handleOpenCloseFilterDrawer();
        this.setupOptionUI();
        this.handleRenderOptionsFilter();
        this.removeAllFiltersHandler();
      }
      //Drawer Filter
      extractOptions(products) {
        const optionsMap = {};

        // Assuming this.filters is available in the context
        const filterOptions = this.filters.map((filterObj) => filterObj.filter);

        products.forEach(({ product }) => {
          product.variants.forEach((variant) => {
            product.options
              .filter((option) => option !== 'Title' && filterOptions.includes(option))
              .forEach((optionName, index) => {
                const optionKey = `option${index + 1}`;
                if (variant[optionKey]) {
                  if (!optionsMap[optionName]) {
                    optionsMap[optionName] = {};
                  }
                  if (!optionsMap[optionName][variant[optionKey]]) {
                    optionsMap[optionName][variant[optionKey]] = 0;
                  }
                  optionsMap[optionName][variant[optionKey]] += 1;
                }
              });
          });
        });

        // Convert the optionsMap to the desired format
        const optionsArray = Object.entries(optionsMap).map(([key, values]) => ({
          option_name: key,
          values: Object.entries(values).map(([value, count]) => ({
            value: value,
            count: count,
          })),
        }));
        return optionsArray;
      }
      setupOptionUI() {
        if (this.optionsList.length > 0) {
          this.optionsList.forEach((option) => {
            const drawerFilterItem = document.createElement('div');
            drawerFilterItem.className = 'drawer_filter_item';

            // Create the span element for the title
            const title = document.createElement('span');
            title.className = 'filter_item_title';
            title.textContent = option.option_name;

            // Create the img element for the arrow
            const arrowDawn = document.createElement('img');
            arrowDawn.className = 'arrow_dawn';
            arrowDawn.src = "{{ 'arrow_dawn.png' | asset_url }}";
            arrowDawn.width = ''; // Set width if needed
            arrowDawn.height = ''; // Set height if needed

            // Append the span and img to the main div
            drawerFilterItem.appendChild(title);
            drawerFilterItem.appendChild(arrowDawn);

            // Find the target wrapper div
            const targetDiv = document.querySelector('.drawer_filter_wrapper');

            // Inject the new HTML structure into the target wrapper div
            targetDiv.appendChild(drawerFilterItem);
          });
        }
      }
      handleRenderOptionsFilter() {
        let render_options_filter_container = this.querySelector('.render_options_filter_container');
        let drawer_filter_items = this.querySelectorAll('.drawer_filter_item');
        let navigation_container = this.querySelector('.navigation_container');
        //Open options filter
        drawer_filter_items.forEach((filter_item, index) => {
          filter_item.addEventListener('click', () => {
            //check the type of options. In our case the price is the only different option

            //PRICE
            if (filter_item.querySelector('span').innerHTML == 'Preis') {
              // Define the HTML content to inject
              const htmlContent = `
                  <div class="navigation_container">
                      <svg viewBox="0 0 14 10" fill="none" aria-hidden="true" focusable="false" class="icon icon-arrow" xmlns="http://www.w3.org/2000/svg">
                          <path fill-rule="evenodd" clip-rule="evenodd" d="M8.537.808a.5.5 0 01.817-.162l4 4a.5.5 0 010 .708l-4 4a.5.5 0 11-.708-.708L11.793 5.5H1a.5.5 0 010-1h10.793L8.646 1.354a.5.5 0 01-.109-.546z" fill="currentColor"></path>
                      </svg>
                      <span>Preis</span>
                  </div>         
                  <div class="highest_price_indicator">
                      Der höchste Preis ist ${this.maxPrice} ${this.currency}
                  </div>
                  <div class="range_inputs_container">   
                      <div class="price_container"> 
                          <span class="currency">${this.currency}</span>
                          <div class="input_container">
                              <input type="text" id="start_price" placeholder="Von">
                          </div>             
                      </div>
                      <div class="price_container">                   
                          <span class="currency">${this.currency}</span>
                          <div class="input_container">
                              <input type="text" id="end_price" placeholder="Bis">                
                          </div>             
                      </div>
                  </div>`;
              // Find the target div with class "rendered_options_wrapper"
              let rendered_options_wrapper = document.querySelector('.rendered_options_wrapper');

              // Inject the HTML content
              rendered_options_wrapper.innerHTML = htmlContent;
              //Close options filter
              rendered_options_wrapper.querySelector('.navigation_container').addEventListener('click', () => {
                requestAnimationFrame(() => {
                  render_options_filter_container.style.transform = 'translateX(100%)';
                });
              });
              function debounce(callback, delay) {
                let debounceTimer;
                return function () {
                  const context = this;
                  const args = arguments;
                  clearTimeout(debounceTimer);
                  debounceTimer = setTimeout(() => callback.apply(context, args), delay);
                };
              }

              //Add listeners for the input if it has changes and update the min/max values accordingly
              rendered_options_wrapper.querySelectorAll('input').forEach((input, index) => {
                if (index == 0) {
                  input.value = this.filter_min_price;
                } else {
                  input.value = this.filter_max_price;
                }
                input.addEventListener(
                  'input',
                  debounce(
                    function (event) {
                      // Get the new value of the input
                      const newValue = event.target.value;
                      if (index == 0) {
                        this.filter_min_price = newValue;
                      } else {
                        this.filter_max_price = newValue;
                      }
                    }.bind(this),
                    750
                  )
                );
              });
            } else {
              if (this.optionsList.length > 0) {
                // Define the HTML content to inject
                const htmlContent = `
                      <div class="navigation_container">
                          <svg viewBox="0 0 14 10" fill="none" aria-hidden="true" focusable="false" class="icon icon-arrow" xmlns="http://www.w3.org/2000/svg">
                              <path fill-rule="evenodd" clip-rule="evenodd" d="M8.537.808a.5.5 0 01.817-.162l4 4a.5.5 0 010 .708l-4 4a.5.5 0 11-.708-.708L11.793 5.5H1a.5.5 0 010-1h10.793L8.646 1.354a.5.5 0 01-.109-.546z" fill="currentColor"></path>
                          </svg>
                          <span>${this.optionsList[index - 1].option_name}</span>
                      </div> 
                      <div class="list_options_col">   
                      ${this.optionsList[index - 1].values
                        .map((value, index) => {
                          return `<div class="option_row"> 
                                    <div class="check_input"></div>
                                    <span class="option_value">${value.value} (${value.count})</span>
                                  </div>`;
                        })
                        .join('')}
                      </div>         
                      `;
                // Find the target div with class "rendered_options_wrapper"
                let rendered_options_wrapper = document.querySelector('.rendered_options_wrapper');

                // Inject the HTML content
                rendered_options_wrapper.innerHTML = htmlContent;
                //Close options filter
                rendered_options_wrapper.querySelector('.navigation_container').addEventListener('click', () => {
                  requestAnimationFrame(() => {
                    render_options_filter_container.style.transform = 'translateX(100%)';
                  });
                });

                //Add click event to option
                rendered_options_wrapper.querySelectorAll('.option_row').forEach((option_row) => {
                  const optionName = this.optionsList[index - 1].option_name.toLowerCase();
                  const optionValue = option_row.querySelector('.option_value').textContent.split(' ')[0];
                  const filterKey = `filter.v.option.${optionName}=${optionValue}`;
                  const regex = new RegExp(`&${filterKey}`);
                  if (this.filter_txt.search(regex) !== -1) {
                    option_row.querySelector('.check_input').classList.add('active_check');
                  }
                  option_row.addEventListener('click', () => {
                    if (option_row.querySelector('.check_input').classList.contains('active_check')) {
                      option_row.querySelector('.check_input').classList.remove('active_check');
                      // Remove the filter from filter_txt
                      this.filter_txt = this.filter_txt.replace(regex, '');
                    } else {
                      option_row.querySelector('.check_input').classList.add('active_check');
                      // Add the filter to filter_txt
                      this.filter_txt += `&${filterKey}`;
                    }
                  });
                });
              }
            }
            requestAnimationFrame(() => {
              render_options_filter_container.style.transform = 'translateX(0%)';
            });
          });
        });
      }
      handleOpenCloseFilterDrawer() {
        let all_filters = this.querySelector('.all_filters');
        let all_filters_drawer_container = this.querySelector('.all_filters_drawer_container');
        let overlay_dark = all_filters_drawer_container.querySelector('.overlay_dark');
        let x_icon_filter_drawer = all_filters_drawer_container.querySelector('.x_icon_filter_drawer');
        let drawer_filter_containre = all_filters_drawer_container.querySelector('.drawer_filter_containre');
        all_filters.querySelector('.all_filters_txt').addEventListener('click', () => {
          all_filters_drawer_container.style.display = 'flex';
          document.querySelector('#shopify-section-header-section').style.display = 'none';
          document.querySelector('#shopify-section-annoncement-bar-section').style.display = 'none';
          document.querySelector('body').style.overflowY = 'hidden';

          requestAnimationFrame(() => {
            overlay_dark.style.opacity = 1;
            drawer_filter_containre.style.transform = 'translateX(0%)';
          });
        });
        let closers = [x_icon_filter_drawer, overlay_dark];
        closers.forEach((c) => {
          c.addEventListener('click', () => {
            requestAnimationFrame(() => {
              overlay_dark.style.opacity = 0;
              drawer_filter_containre.style.transform = 'translateX(100%)';
              setTimeout(() => {
                all_filters_drawer_container.style.display = 'none';
                document.querySelector('#shopify-section-header-section').style.display = 'flex';
                document.querySelector('#shopify-section-annoncement-bar-section').style.display = 'flex';
                document.querySelector('body').style.overflowY = 'auto';
              }, 500);
            });
          });
        });
      }
      ajaxFilterHandler(filter) {
        //ALWAYS Apend Sorting at the end
        const regex = /&sort_by=[^&]*/;
        if (this.current_sort != '') {
          if (filter.search(regex) !== -1) {
            // If it exists, replace the existing segment with the new value
            filter = filter.replace(regex, '&' + this.current_sort);
          } else {
            // If it does not exist, append the new segment
            filter += '&' + this.current_sort;
          }
        }
        this.loading(true);
        fetch('/' + this.current_search + '&sections=search-section' + filter)
          .then((response) => {
            return response.json();
          })
          .then((res) => {
            if (res.status) {
              return;
            } else {
              //Update filters
              this.querySelector('.slider_products_container').innerHTML =
                new DOMParser()
                  .parseFromString(res['search-section'], 'text/html')
                  .querySelector('#shopify-section-search-section .slider_products_container') != null
                  ? new DOMParser()
                      .parseFromString(res['search-section'], 'text/html')
                      .querySelector('#shopify-section-search-section .slider_products_container').innerHTML
                  : '';
              //Update the tag filters
              this.querySelector('.tags_filter').innerHTML =
                new DOMParser()
                  .parseFromString(res['search-section'], 'text/html')
                  .querySelector('#shopify-section-search-section .tags_filter') != null
                  ? new DOMParser()
                      .parseFromString(res['search-section'], 'text/html')
                      .querySelector('#shopify-section-search-section .tags_filter').innerHTML
                  : '';
              let filter_tag_items = this.querySelector('.tags_filter').querySelectorAll('.filter_tag_item');
              let remove_all = this.querySelector('.tags_filter').querySelector('.remove_all');
              if (filter_tag_items.length > 0) {
                filter_tag_items.forEach((filter_tag_item) => {
                  filter_tag_item.addEventListener('click', () => {
                    let title_tag = filter_tag_item.querySelector('.title_tag');
                    let option_name = title_tag.innerHTML.split(':')[0].toLowerCase();
                    let option_value = title_tag.innerHTML.split(': ')[1];
                    const filterKey = `filter.v.option.${option_name}=${option_value}`;
                    const regex = new RegExp(`&${filterKey}`);
                    this.filter_txt = this.filter_txt.replace(regex, '');
                  });
                });
              }
              if (remove_all) {
                remove_all.addEventListener('click', () => {
                  this.filter_txt = '';
                });
              }
              this.handleRenderOptionsFilter();
              //Load product images
              let images = this.querySelectorAll('.slider_products_container img.lazyloadSkeleton');
              if (images.length > 0) {
                images.forEach((image) => {
                  image.src = image.dataset.src;
                  image.onload = () => {
                    image.classList.add('loaded');
                    const parent = image.closest('div');
                    if (parent) {
                      parent.classList.add('loaded'); // Add class to remove skeleton
                    }
                  };
                  image.classList.remove('lazyloadSkeleton');
                });
              }
            }
          })
          .catch((error) => {
            console.error('Error:', error);
          })
          .finally(() => {
            this.loading(false);
          });
      }
      loading(isLoading) {
        let sorting_container = this.querySelector('.sorting_container');
        if (isLoading) {
          sorting_container.classList.add('loading');
        } else {
          sorting_container.classList.remove('loading');
        }
      }
      removeAllFiltersHandler() {
        let all_remove_buttons = this.querySelectorAll('.remove_all_filters_btn');
        all_remove_buttons.forEach((btn) => {
          btn.addEventListener('click', () => {
            let render_options_filter_container = btn.closest('.render_options_filter_container');
            if (render_options_filter_container.querySelector('.range_inputs_container')) {
              //Empty the inputs
              render_options_filter_container.querySelectorAll('input').forEach((input, index) => {
                input.value = '';
                this.filter_min_price = '';
                this.filter_max_price = '';
              });
              let filter_txt_tmp = this.filter_txt;
              const regexMin = /&filter\.v\.price\.gte=[^&]*/;
              const regexMax = /&filter\.v\.price\.lte=[^&]*/;
              filter_txt_tmp = filter_txt_tmp.replace(regexMin, '');
              filter_txt_tmp = filter_txt_tmp.replace(regexMax, '');
              this.filter_txt = filter_txt_tmp;
            } else if (render_options_filter_container) {
              let filter_txt_tmp = this.filter_txt;
              render_options_filter_container.querySelectorAll('.option_row').forEach((option_row, index) => {
                if (option_row.querySelector('.check_input').classList.contains('active_check')) {
                  const optionName = render_options_filter_container
                    .querySelector('.navigation_container span')
                    .innerHTML.toLowerCase();
                  const optionValue = option_row.querySelector('.option_value').textContent.split(' ')[0];
                  const filterKey = `filter.v.option.${optionName}=${optionValue}`;
                  const regex = new RegExp(`&${filterKey}`);
                  filter_txt_tmp = filter_txt_tmp.replace(regex, '');
                  option_row.querySelector('.check_input').classList.remove('active_check');
                }
              });
              this.filter_txt = filter_txt_tmp;
            } else {
              this.filter_txt = '';
            }
          });
        });
      }
      //Tags Filter
      handleFilterProductTags() {
        let filter_tab_container = this.querySelector('.filter_tab_container');
        this.tags.forEach((tag) => {
          const div = document.createElement('div');
          div.className = 'tab_filter_item';
          div.innerHTML = `${tag}`;
          filter_tab_container.appendChild(div);
        });
      }
      handleTabFilter() {
        let tabs = this.querySelectorAll('.tab_filter_item');
        const productCards = this.querySelectorAll('.product_card_container');

        tabs.forEach((tab, index) => {
          tab.addEventListener('click', () => {
            if (!tab.classList.contains('active_filter_item')) {
              tabs.forEach((t) => {
                t.classList.remove('active_filter_item');
              });
              tab.classList.add('active_filter_item');
              productCards.forEach((card) => {
                const productData = this.products.find((product) => product['product'].id == card.dataset.productId);
                if (productData && productData['product'].tags.includes(this.tags[index])) {
                  card.style.display = 'flex';
                } else {
                  card.style.display = 'none';
                }
              });
            } else {
              tab.classList.remove('active_filter_item');
              productCards.forEach((card) => {
                card.style.display = 'flex';
              });
            }
          });
        });
      }
      scrollBehaviorHandler() {
        this.querySelectorAll('.tab_content_container').forEach((tab_content_container) => {
          // Select all toggle buttons
          const toggleButtons = tab_content_container.querySelectorAll('.toggle_btn');
          // Select the choices container
          const choicesContainer = tab_content_container.querySelector('.choices');
          const choiceCards = tab_content_container.querySelectorAll('.choice_card');

          toggleButtons.forEach((button) => {
            button.addEventListener('click', function () {
              // Get the index of the clicked toggle button
              const index = parseInt(button.dataset.index);

              // Calculate the scroll position
              const cardWidth = choiceCards[0].offsetWidth;
              const scrollPosition = cardWidth * (index - 1);
              choiceCards[index - 1].click();
              // Scroll to the appropriate position
              choicesContainer.scrollTo({
                left: scrollPosition,
                behavior: 'smooth',
              });

              // Remove active class from all toggle buttons
              toggleButtons.forEach((btn) => btn.classList.remove('active_toggle'));
              // Add active class to the clicked toggle button
              button.classList.add('active_toggle');
            });
          });
        });
      }
      handleLoading(isLoading) {
        let main_search_page_section = this.querySelector('.main_search_page_section');
        main_search_page_section.style.opacity = isLoading ? '0.9' : '1';
        main_search_page_section.style.pointerEvents = isLoading ? 'none' : 'all';
      }
      replaceHTML(json) {
        //Update filters
        this.querySelector('.filter_container').innerHTML = new DOMParser()
          .parseFromString(json['search-section'], 'text/html')
          .querySelector('#shopify-section-search-section .filter_container').innerHTML;
        this.products = JSON.parse(this.querySelector('#products-json').innerHTML);
        const uniqueTags = new Set();
        this.products.forEach((product) => {
          if (product['product'].tags && Array.isArray(product['product'].tags)) {
            product['product'].tags.forEach((tag) => uniqueTags.add(tag));
          }
        });
        this.tags = Array.from(uniqueTags);
        this.handleFilterProductTags();

        //Update product cards
        this.querySelector('.slider_products_container').innerHTML = new DOMParser()
          .parseFromString(json['search-section'], 'text/html')
          .querySelector('#shopify-section-search-section .slider_products_container').innerHTML;

        //Load product images
        let images = this.querySelectorAll('.slider_products_container img.lazyloadSkeleton');
        if (images.length > 0) {
          images.forEach((image) => {
            image.src = image.dataset.src;
            image.onload = () => {
              image.classList.add('loaded');
              const parent = image.closest('div');
              if (parent) {
                parent.classList.add('loaded'); // Add class to remove skeleton
              }
            };
            image.classList.remove('lazyloadSkeleton');
          });
        }

        //Scroll Behavior Handler
        this.scrollBehaviorHandler();

        //Handle Tab filters
        this.handleTabFilter();

        //HandleSortingFilter
        this.handleSortingFilter();

        //Update Filter Drawer
        this.querySelector('.sorting_container').innerHTML = new DOMParser()
          .parseFromString(json['search-section'], 'text/html')
          .querySelector('#shopify-section-search-section .sorting_container').innerHTML;
        this.initFilterDrawer();
      }
      handleSortingFilter() {
        let drop_down_container = this.querySelector('.drop_down_container');
        let sorting = this.querySelector('.sorting');
        let sort_links = this.querySelectorAll('.sort_link');
        sorting.addEventListener('click', () => {
          drop_down_container.classList.toggle('active_dropdown');
        });
        sort_links.forEach((sort_link) => {
          sort_link.addEventListener('click', () => {
            let drop_down_container = this.querySelector('.drop_down_container');
            this.current_sort = sort_link.getAttribute('url');
            let filter = this.filter_txt;
            this.filter_txt = filter;
            drop_down_container.parentElement.querySelector('span').innerHTML = sort_link.innerHTML;
          });
        });
        document.addEventListener('click', (event) => {
          const isClickInsideDropdown = sorting.contains(event.target);
          if (!isClickInsideDropdown) {
            drop_down_container.classList.remove('active_dropdown');
          }
        });
      }
    }
  );
}
