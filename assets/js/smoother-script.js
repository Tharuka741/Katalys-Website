
$(function () {

  gsap.registerPlugin(ScrollTrigger, ScrollSmoother);

  const prefersReducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  const useSmoother = !prefersReducedMotion && window.matchMedia("(min-width: 1200px)").matches;

  ScrollTrigger.normalizeScroll(false);

  let smoother = null;

  if (useSmoother) {
    smoother = ScrollSmoother.create({
      smooth: 2,
      effects: true,
    });
  }

  function getNavbarOffset() {
    const navbar = document.querySelector(".navbar");
    return navbar ? navbar.offsetHeight + 16 : 96;
  }

  // Handle anchor links with ScrollSmoother
  $('a[href^="#"]').on('click', function(e) {
    const target = $(this).attr('href');
    
    // Skip if it's just "#" or "#0"
    if (target === '#' || target === '#0') {
      e.preventDefault();
      return false;
    }
    
    const targetElement = $(target);
    
    if (targetElement.length) {
      e.preventDefault();
      
      // Close mobile menu if open
      $('.navbar .navbar-collapse').removeClass('show');
      
      if (smoother) {
        smoother.scrollTo(targetElement[0], true, "top " + getNavbarOffset() + "px");
      } else {
        window.scrollTo({
          top: Math.max(targetElement.offset().top - getNavbarOffset(), 0),
          behavior: prefersReducedMotion ? "auto" : "smooth"
        });
      }
      
      return false;
    }
  });

  // Scroll to the section in the URL hash when arriving from another page
  $(window).on('load', function() {
    const hash = window.location.hash;

    if (!hash || hash === '#0') {
      return;
    }

    const targetElement = document.getElementById(hash.slice(1));

    if (!targetElement) {
      return;
    }

    setTimeout(function() {
      if (smoother) {
        smoother.scrollTo(targetElement, false, "top " + getNavbarOffset() + "px");
      } else {
        window.scrollTo({
          top: Math.max($(targetElement).offset().top - getNavbarOffset(), 0),
          behavior: "auto"
        });
      }
    }, 100);
  });

});
