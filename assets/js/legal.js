
// Legal pages: pinned table of contents + active section highlighting
$(window).on("load", function () {

  const toc = document.querySelector(".legal-toc");
  const body = document.querySelector(".legal-body");

  if (!toc || !body) {
    return;
  }

  const topOffset = 120;
  const mm = gsap.matchMedia();

  // Pin the table of contents on desktop, but only when it fits in the viewport
  mm.add("(min-width: 992px)", function () {
    if (toc.offsetHeight > window.innerHeight - topOffset - 20) {
      return;
    }

    ScrollTrigger.create({
      trigger: toc,
      start: "top " + topOffset + "px",
      endTrigger: body,
      end: function () {
        return "bottom " + (topOffset + toc.offsetHeight) + "px";
      },
      pin: true,
      pinSpacing: false
    });
  });

  document.querySelectorAll(".legal-section").forEach(function (section) {
    ScrollTrigger.create({
      trigger: section,
      start: "top 40%",
      end: "bottom 40%",
      onToggle: function (self) {
        if (self.isActive) {
          $(".legal-toc a").removeClass("active");
          $('.legal-toc a[href="#' + section.id + '"]').addClass("active");
        }
      }
    });
  });

  ScrollTrigger.refresh();
});
