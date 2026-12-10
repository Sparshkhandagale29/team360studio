/**
 * Shared Gallery CMS Loader (Experimental)
 * Dynamically renders project gallery grids and residential category tabs from gallery-data.json
 * while preserving exact card layout, fade-up animations, and lightbox behavior.
 */
(function () {
  document.addEventListener('DOMContentLoaded', () => {
    const grid = document.getElementById('dynamic-gallery-grid');
    if (!grid) return;

    const pageType = grid.getAttribute('data-gallery-page');
    const tabsContainer = document.getElementById('residential-category-tabs');
    const lightbox = document.getElementById('portfolio-lightbox');
    const lightboxImg = document.getElementById('lightbox-target-img');

    const fadeObserver = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          if (entry.isIntersecting) {
            entry.target.classList.add('visible');
            fadeObserver.unobserve(entry.target);
          }
        });
      },
      { threshold: 0.05, rootMargin: '0px 0px 40px 0px' }
    );

    function createGalleryCard(item) {
      const card = document.createElement('div');
      card.className = 'gallery-item fade-up';

      const img = document.createElement('img');
      const fullPath = item.image || item.thumb || '';
      const thumbPath = item.thumb || fullPath;
      img.src = thumbPath;
      img.setAttribute('data-fullsrc', fullPath);
      img.alt = item.alt || item.caption || 'Team 360 Studio Interior Design';
      img.loading = 'lazy';
      img.decoding = 'async';

      if (thumbPath !== fullPath) {
        img.onerror = function () {
          this.onerror = null;
          this.src = fullPath;
        };
      }

      const caption = document.createElement('div');
      caption.className = 'gallery-caption';
      caption.textContent = item.caption || '';

      card.appendChild(img);
      card.appendChild(caption);
      return card;
    }

    function renderItems(items) {
      grid.innerHTML = '';
      const fragment = document.createDocumentFragment();
      items.forEach((item) => {
        const card = createGalleryCard(item);
        fragment.appendChild(card);
        fadeObserver.observe(card);
      });
      grid.appendChild(fragment);
    }

    // Delegated lightbox click listener (works across initial render and tab switches)
    grid.addEventListener('click', (e) => {
      const img = e.target.closest('.gallery-item img');
      if (!img || !lightbox || !lightboxImg) return;
      lightboxImg.src = img.getAttribute('data-fullsrc') || img.getAttribute('src');
      lightbox.style.display = 'flex';
      document.body.style.overflow = 'hidden';
    });

    fetch('gallery-data.json')
      .then((res) => {
        if (!res.ok) throw new Error('Failed to load gallery-data.json');
        return res.json();
      })
      .then((data) => {
        if (pageType === 'residential') {
          const resData = data.residential || {};
          const subKeys = ['living-room', 'bedroom', 'bespoke-space', 'dining-room', 'kitchen'];

          const getFeaturedAll = () => {
            const allItems = [];
            subKeys.forEach((key) => {
              (resData[key] || []).forEach((item) => {
                if (item.featuredOnVillaPage !== false) {
                  allItems.push(item);
                }
              });
            });
            return allItems.sort((a, b) => {
              const oa = typeof a.villaOrder === 'number' ? a.villaOrder : 9999;
              const ob = typeof b.villaOrder === 'number' ? b.villaOrder : 9999;
              return oa - ob;
            });
          };

          const getCategoryItems = (key) => {
            const list = [...(resData[key] || [])];
            return list.sort((a, b) => {
              const fa = a.featuredOnVillaPage !== false ? 0 : 1;
              const fb = b.featuredOnVillaPage !== false ? 0 : 1;
              if (fa !== fb) return fa - fb;
              const oa = typeof a.villaOrder === 'number' ? a.villaOrder : 9999;
              const ob = typeof b.villaOrder === 'number' ? b.villaOrder : 9999;
              return oa - ob;
            });
          };

          // Initial render: matches live Luxury Villas main grid
          renderItems(getFeaturedAll());

          if (tabsContainer) {
            tabsContainer.addEventListener('click', (e) => {
              const btn = e.target.closest('.gallery-tab-btn');
              if (!btn) return;
              const cat = btn.getAttribute('data-category');
              tabsContainer.querySelectorAll('.gallery-tab-btn').forEach((b) => {
                b.classList.remove('active');
                b.setAttribute('aria-pressed', 'false');
              });
              btn.classList.add('active');
              btn.setAttribute('aria-pressed', 'true');

              if (cat === 'all') {
                renderItems(getFeaturedAll());
              } else {
                renderItems(getCategoryItems(cat));
              }
            });
          }
        } else if (pageType === 'commercial') {
          renderItems(data.commercial || []);
        } else if (pageType === 'hospitality') {
          renderItems(data.hospitality || []);
        }
      })
      .catch((err) => {
        console.error('Gallery loader error:', err);
      });
  });
})();
