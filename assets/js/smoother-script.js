
$(function () {

  gsap.registerPlugin(ScrollTrigger, ScrollSmoother);

  ScrollTrigger.normalizeScroll(false);

  // create the smooth scroller FIRST!
  let smoother = ScrollSmoother.create({
    smooth: 2,
    effects: true,
  });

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
      
      // Scroll to target using ScrollSmoother
      smoother.scrollTo(targetElement[0], true, "top 80px");
      
      return false;
    }
  });

});