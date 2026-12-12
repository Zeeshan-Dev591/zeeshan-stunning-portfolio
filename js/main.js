(function ($) {
    "use strict";
    
    // loader
    var loader = function () {
        setTimeout(function () {
            if ($('#loader').length > 0) {
                $('#loader').removeClass('show');
            }
        }, 1);
    };
    loader();
    
    
    // Initiate the wowjs
    new WOW().init();
    
    
    // Back to top button
    $(window).scroll(function () {
        if ($(this).scrollTop() > 200) {
            $('.back-to-top').fadeIn('slow');
        } else {
            $('.back-to-top').fadeOut('slow');
        }
    });
    $('.back-to-top').click(function () {
        $('html, body').animate({scrollTop: 0}, 1500, 'easeInOutExpo');
        return false;
    });
    
    
    // Sticky Navbar
    $(window).scroll(function () {
        if ($(this).scrollTop() > 0) {
            $('.navbar').addClass('nav-sticky');
        } else {
            $('.navbar').removeClass('nav-sticky');
        }
    });
    
    
    // Smooth scrolling on the navbar links
    $(".navbar-nav a").on('click', function (event) {
        if (this.hash !== "") {
            event.preventDefault();
            var hash = this.hash;
            
            $('html, body').animate({
                scrollTop: $(hash).offset().top - 45
            }, 1500, 'easeInOutExpo');
            if (history.pushState) {
                history.pushState(null, null, hash);
            } else {
                window.location.hash = hash;
            }
            
            if ($(this).parents('.navbar-nav').length) {
                $('.navbar-nav .active').removeClass('active');
                $(this).closest('a').addClass('active');
            }
        }
    });
    
    
    // Typed Initiate
    if ($('.hero .hero-text h2').length == 1) {
        var typed_strings = $('.hero .hero-text .typed-text').text();
        var typed = new Typed('.hero .hero-text h2', {
            strings: typed_strings.split(', '),
            typeSpeed: 100,
            backSpeed: 20,
            smartBackspace: false,
            loop: true
        });
    }


    // Hero opening animation (replays on every page load/refresh)
    function playHeroAnimation() {
        var $items = $('.hero .hero-anim');
        $items.removeClass('hero-anim-show');
        // force reflow so the animation can replay cleanly
        void $('.hero')[0].offsetWidth;
        $items.each(function (i) {
            var $el = $(this);
            setTimeout(function () {
                $el.addClass('hero-anim-show');
            }, 120 + (i * 180));
        });
    }
    playHeroAnimation();


    // Services mega menu
    // - Desktop: opens on hover (CSS) and also via JS hover intent as a failsafe (no disappearing gap).
    // - Mobile: ONLY the dropdown button toggles the mega menu. The "Services" text link navigates to #service.
    var $mega = $('#servicesMega');
    var $megaToggle = $('#servicesToggle');
    var megaCloseTimer = null;

    function isMobileNav() {
        return window.matchMedia('(max-width: 991.98px)').matches;
    }

    function openMegaMenu() {
        clearTimeout(megaCloseTimer);
        $mega.addClass('mega-open');
        $megaToggle.attr('aria-expanded', 'true');
        if (isMobileNav()) {
            $('body').addClass('mega-menu-open');
        }
    }
    function closeMegaMenu() {
        clearTimeout(megaCloseTimer);
        $mega.removeClass('mega-open');
        $megaToggle.attr('aria-expanded', 'false');
        $('body').removeClass('mega-menu-open');
    }
    function scheduleCloseMegaMenu() {
        clearTimeout(megaCloseTimer);
        megaCloseTimer = setTimeout(function () {
            if (!isMobileNav()) closeMegaMenu();
        }, 220);
    }

    // Dropdown button toggles menu (independent from Services text link)
    $megaToggle.on('click', function (e) {
        e.preventDefault();
        e.stopPropagation();
        if ($mega.hasClass('mega-open')) {
            closeMegaMenu();
        } else {
            openMegaMenu();
        }
    });

    // Desktop hover intent (failsafe in addition to CSS)
    $mega.on('mouseenter', function () {
        if (isMobileNav()) return;
        clearTimeout(megaCloseTimer);
        openMegaMenu();
    });
    $mega.on('mouseleave', function () {
        if (isMobileNav()) return;
        scheduleCloseMegaMenu();
    });
    // Also keep open when pointer is over the menu panel itself
    $mega.find('.mega-menu').on('mouseenter', function () {
        if (isMobileNav()) return;
        clearTimeout(megaCloseTimer);
        openMegaMenu();
    });

    // Prevent clicks inside the mega menu from bubbling to document close handler
    $mega.find('.mega-menu').on('click', function (e) {
        e.stopPropagation();
    });

    // Clicking the Services text link should navigate to section (and close menu on mobile)
    $('.nav-mega-link').on('click', function () {
        closeMegaMenu();
        if (isMobileNav()) {
            $('.navbar-collapse').collapse('hide');
        }
    });

    // Close when clicking outside
    $(document).on('click', function (e) {
        if (!$(e.target).closest('#servicesMega').length) {
            closeMegaMenu();
        }
    });

    // Close when a service item is chosen
    $('.mega-service-item').on('click', function () {
        closeMegaMenu();
        if (isMobileNav()) {
            $('.navbar-collapse').collapse('hide');
        }
    });

    // Close when any other nav link is chosen
    $('.navbar-nav .nav-link').not('.nav-mega-link').on('click', function () {
        if (isMobileNav()) {
            closeMegaMenu();
            $('.navbar-collapse').collapse('hide');
        }
    });

    // When mobile navbar collapses, also close mega menu
    $('#navbarCollapse').on('hidden.bs.collapse', function () {
        closeMegaMenu();
    });

    // Close on Escape
    $(document).on('keydown', function (e) {
        if (e.key === 'Escape') {
            closeMegaMenu();
        }
    });

    // Reset state when resizing
    $(window).on('resize', function () {
        clearTimeout(megaCloseTimer);
        if (!isMobileNav()) {
            $('body').removeClass('mega-menu-open');
        } else if (!$mega.hasClass('mega-open')) {
            $('body').removeClass('mega-menu-open');
        }
    });

    // keep navbar from covering anchor targets when fixed
    $('.navbar-nav a[href^="#"]').on('click', function () {
        var target = this.hash;
        if (!target) return;
        var $t = $(target);
        if (!$t.length) return;
        // smooth-scroll handler already exists above; just ensure mega closes
        closeMegaMenu();
    });

    // Services mega menu visual switcher
    $('.mega-service-item').on('mouseenter focus click', function () {
        var service = $(this).data('service');
        var $menu = $(this).closest('.mega-menu');
        $(this).addClass('active').siblings('.mega-service-item').removeClass('active');
        $menu.find('.mega-visual-panel').removeClass('active');
        $menu.find('.mega-visual-panel[data-service="' + service + '"]').addClass('active');
    });

    // Contact form (Formspree) async submit with inline status
    function shakeForm($el) {
        $el.removeClass('form-shake');
        // force reflow
        if ($el[0]) { void $el[0].offsetWidth; }
        $el.addClass('form-shake');
    }

    function handleContactSubmit(event) {
        if (event) event.preventDefault();
        var $form = $('#contactForm');
        var $btn = $('#sendMessageButton');
        var $success = $('#success');
        var name = $.trim($('#name').val());
        var email = $.trim($('#email').val());
        var subject = $.trim($('#subject').val());
        var message = $.trim($('#message').val());

        // basic client-side validation
        $form.find('.help-block').text('').removeClass('error-show');
        $form.find('.form-control').removeClass('input-error');
        var valid = true;
        function invalidate($input, msg) {
            $input.addClass('input-error');
            $input.next('.help-block').text(msg).addClass('error-show');
            valid = false;
        }
        if (!name) { invalidate($('#name'), 'Please enter your name'); }
        if (!email) { invalidate($('#email'), 'Please enter your email'); }
        else if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) { invalidate($('#email'), 'Please enter a valid email address'); }
        if (!subject) { invalidate($('#subject'), 'Please enter a subject'); }
        if (!message) { invalidate($('#message'), 'Please enter your message'); }

        if (!valid) {
            shakeForm($form);
            shakeForm($btn);
            var $firstError = $form.find('.input-error').first();
            if ($firstError.length) { $firstError.focus(); }
            return false;
        }

        $btn.prop('disabled', true).text('Sending...');
        $.ajax({
            url: $form.attr('action'),
            method: 'POST',
            data: $form.serialize(),
            dataType: 'json',
            headers: { 'Accept': 'application/json' }
        }).done(function () {
            $success.html("<div class='alert alert-success' style='margin-top:15px;'><button type='button' class='close' data-dismiss='alert' aria-hidden='true'>&times;</button><strong>Your message has been sent. Thank you for reaching out!</strong></div>");
            $form.trigger('reset');
            $form.find('.form-control').removeClass('input-error');
        }).fail(function () {
            $success.html("<div class='alert alert-danger' style='margin-top:15px;'><button type='button' class='close' data-dismiss='alert' aria-hidden='true'>&times;</button><strong>Sorry, something went wrong. Please try again or reach out via LinkedIn.</strong></div>");
        }).always(function () {
            $btn.prop('disabled', false).text('Send Message');
            setTimeout(function () { $success.html(''); }, 7000);
        });
        return false;
    }

    $('#contactForm').off('submit').on('submit', handleContactSubmit);
    $(document).off('click.contactSend', '#sendMessageButton').on('click.contactSend', '#sendMessageButton', function (e) {
        if (e && e.preventDefault) e.preventDefault();
        return handleContactSubmit(e);
    });
    // Native fallback (extra safety)
    document.addEventListener('DOMContentLoaded', function () {
        var btn = document.getElementById('sendMessageButton');
        var form = document.getElementById('contactForm');
        if (form) {
            form.addEventListener('submit', function (e) { e.preventDefault(); handleContactSubmit(e); });
        }
        if (btn) {
            btn.addEventListener('click', function (e) { e.preventDefault(); handleContactSubmit(e); });
        }
    });

    // Clear field error on input
    $('#contactForm .form-control').on('input', function () {
        $(this).removeClass('input-error');
        $(this).next('.help-block').text('').removeClass('error-show');
    });
    
    
    // Skills
    $('.skills').waypoint(function () {
        $('.progress .progress-bar').each(function () {
            $(this).css("width", $(this).attr("aria-valuenow") + '%');
        });
    }, {offset: '80%'});


    // Testimonials carousel
    $(".testimonials-carousel").owlCarousel({
        center: true,
        autoplay: true,
        dots: true,
        loop: true,
        responsive: {
            0:{
                items:1
            }
        }
    });
    
    
    
    // Portfolio filter
    var portfolioIsotope = $('.portfolio-container').isotope({
        itemSelector: '.portfolio-item',
        layoutMode: 'fitRows'
    });

    $('#portfolio-filter li').on('click', function () {
        $("#portfolio-filter li").removeClass('filter-active');
        $(this).addClass('filter-active');
        portfolioIsotope.isotope({filter: $(this).data('filter')});
    });
    
})(jQuery);

