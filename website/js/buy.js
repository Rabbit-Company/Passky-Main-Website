// Opens the Passky Premium checkout from store.rabbitpay.net on top of the pricing page.
// Keys only work on the server that created them, so each region is its own product.
(function () {
	"use strict";

	var STORE = "https://store.rabbitpay.net";
	var PRODUCTS = { eu: "passky-premium-eu", us: "passky-premium-us" };

	function checkout(region, quantity) {
		var product = PRODUCTS[region];
		if (!product) return;

		if (window.RabbitPay && typeof window.RabbitPay.buy === "function") {
			window.RabbitPay.buy({ product: product, quantity: quantity, theme: "dark" });
			return;
		}

		// The embed script did not load, for example because it was blocked: the checkout also works as a page of its own.
		window.open(STORE + "/embed/" + product + "?theme=dark" + (quantity > 1 ? "&quantity=" + quantity : ""), "_blank", "noopener");
	}

	var buttons = document.querySelectorAll("[data-passky-region]");
	for (var index = 0; index < buttons.length; index++) {
		buttons[index].addEventListener("click", function (event) {
			var button = event.currentTarget;
			checkout(button.getAttribute("data-passky-region"), Number(button.getAttribute("data-passky-quantity")) || 1);
		});
	}
})();
