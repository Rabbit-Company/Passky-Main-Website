// Opens the donation page from rabbitpay.net on top of this page.
// Without the embed script, for example because it was blocked, the button is a normal link to the same page.
(function () {
	"use strict";

	var PAGE = "dfa8a1b1-793c-432b-8b4d-e0ec038d1f82";

	document.getElementById("donate-btn").addEventListener("click", function (event) {
		if (!window.RabbitPay || typeof window.RabbitPay.donate !== "function") return;
		event.preventDefault();
		window.RabbitPay.donate(PAGE, { theme: "dark" });
	});
})();
