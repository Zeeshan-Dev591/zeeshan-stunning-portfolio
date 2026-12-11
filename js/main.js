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
            
            $('html, body').animate({
                scrollTop: $(this.hash).offset().top - 45
            }, 1500, 'easeInOutExpo');
            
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


    // Services mega menu visual switcher
    $('.mega-service-item').on('mouseenter focus', function () {
        var service = $(this).data('service');
        var $menu = $(this).closest('.mega-menu');
        $(this).addClass('active').siblings('.mega-service-item').removeClass('active');
        $menu.find('.mega-visual-panel').removeClass('active');
        $menu.find('.mega-visual-panel[data-service="' + service + '"]').addClass('active');
    });

    // Contact form (Formspree) async submit with inline status
    $('#contactForm').on('submit', function (event) {
        event.preventDefault();
        var $form = $(this);
        var $btn = $('#sendMessageButton');
        var $success = $('#success');
        var name = $('#name').val();
        var email = $('#email').val();
        var subject = $('#subject').val();
        var message = $('#message').val();

        // basic client-side validation
        $form.find('.help-block').text('');
        var valid = true;
        if (!name) { $('#name').next('.help-block').text('Please enter your name'); valid = false; }
        if (!email) { $('#email').next('.help-block').text('Please enter your email'); valid = false; }
        if (!subject) { $('#subject').next('.help-block').text('Please enter a subject'); valid = false; }
        if (!message) { $('#message').next('.help-block').text('Please enter your message'); valid = false; }
        if (!valid) { return; }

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
        }).fail(function () {
            $success.html("<div class='alert alert-danger' style='margin-top:15px;'><button type='button' class='close' data-dismiss='alert' aria-hidden='true'>&times;</button><strong>Sorry, something went wrong. Please try again or reach out via LinkedIn.</strong></div>");
        }).always(function () {
            $btn.prop('disabled', false).text('Send Message');
            setTimeout(function () { $success.html(''); }, 7000);
        });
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

