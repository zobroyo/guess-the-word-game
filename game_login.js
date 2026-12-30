(function () {
	var inputs = [
		document.getElementById("player1_name_input"),
		document.getElementById("player2_name_input")
	];

	// Storage can be blocked (private mode, strict settings); the game still works without it.
	inputs.forEach(function (input, i) {
		try { input.value = localStorage.getItem("player" + (i + 1) + "_name") || ""; } catch (e) {}
	});

	document.getElementById("login_form").addEventListener("submit", function (event) {
		event.preventDefault();
		var names = inputs.map(function (input, i) {
			return input.value.trim() || "Player " + (i + 1);
		});
		var query = "";
		try {
			localStorage.setItem("player1_name", names[0]);
			localStorage.setItem("player2_name", names[1]);
		} catch (e) {
			query = "#" + names.map(encodeURIComponent).join("&");
		}
		window.location.href = "game_page.html" + query;
	});
})();
