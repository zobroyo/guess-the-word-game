(function () {
	var $ = function (id) { return document.getElementById(id); };

	function storedName(i) {
		var fromHash = location.hash.slice(1).split("&")[i];
		var name = "";
		try { name = fromHash ? decodeURIComponent(fromHash) : localStorage.getItem("player" + (i + 1) + "_name"); } catch (e) {}
		return (name || "").trim().slice(0, 20) || "Player " + (i + 1);
	}

	var names = [storedName(0), storedName(1)];
	var scores = [0, 0];
	var asker = 0; // index of the player setting the word; the other one answers
	var word = "";

	var compose = $("compose");
	var guess = $("guess");
	var result = $("result");
	var wordInput = $("word");
	var answerInput = $("input_check_box");
	var reveal = $("reveal");

	// Keeps the secret off the screen while typing without inviting password managers.
	var canMask = window.CSS && CSS.supports("-webkit-text-security", "disc");

	function setHidden(hidden) {
		if (canMask) wordInput.classList.toggle("masked", hidden);
		else wordInput.type = hidden ? "password" : "text";
		reveal.textContent = hidden ? "Show" : "Hide";
		reveal.setAttribute("aria-pressed", String(!hidden));
	}

	// Same letter from different keyboards (accents, curly apostrophes, double spaces) must match.
	function normalise(text) {
		return text.normalize("NFC").replace(/[\u2018\u2019]/g, "'").trim().replace(/\s+/g, " ").toLowerCase();
	}

	// One entry per visible character, so accents and combining vowel signs stay with their letter.
	function characters(text) {
		return text.match(/\P{M}\p{M}*/gu) || [];
	}

	function isLetter(ch) { return /^[\p{L}\p{N}]/u.test(ch); }

	// Blanks the 2nd, middle and last letter, by position.
	function blankPositions(chars) {
		var letters = [];
		chars.forEach(function (ch, i) { if (isLetter(ch)) letters.push(i); });
		var n = letters.length;
		return new Set([letters[1], letters[Math.floor(n / 2)], letters[n - 1]]);
	}

	function drawTiles(container, chars, blanks, showBlanks) {
		container.textContent = "";
		var group = document.createElement("span");
		container.appendChild(group);
		var spoken = [];
		chars.forEach(function (ch, i) {
			if (ch === " ") {
				group = document.createElement("span");
				container.appendChild(group);
				spoken.push("space");
				return;
			}
			var tile = document.createElement("b");
			var missing = blanks.has(i);
			if (missing) tile.className = showBlanks ? "filled" : "blank";
			tile.textContent = missing && !showBlanks ? "" : ch.toUpperCase();
			spoken.push(missing && !showBlanks ? "blank" : ch);
			group.appendChild(tile);
		});
		container.setAttribute("aria-label", spoken.join(", "));
		var longest = Math.max.apply(null, chars.join("").split(" ").map(function (part) { return characters(part).length; }));
		container.style.setProperty("--n", Math.max(longest, 7));
	}

	function show(panel) {
		[compose, guess, result].forEach(function (el) { el.hidden = el !== panel; });
		window.scrollTo(0, 0);
	}

	function renderTurn() {
		var answerer = 1 - asker;
		$("player_question").textContent = names[asker] + " writes";
		$("player_answer").textContent = names[answerer] + " guesses";
		[0, 1].forEach(function (i) {
			$("player" + (i + 1) + "_name").textContent = names[i];
			$("player" + (i + 1) + "_score").textContent = scores[i];
		});
	}

	function active(i) {
		[0, 1].forEach(function (p) { $("player" + (p + 1) + "_card").classList.toggle("active", p === i); });
		document.body.dataset.turn = i + 1;
	}

	function startTurn() {
		word = "";
		wordInput.value = "";
		answerInput.value = "";
		$("word_error").textContent = "";
		$("answer_error").textContent = "";
		setHidden(true);
		renderTurn();
		active(asker);
		show(compose);
	}

	compose.addEventListener("submit", function (event) {
		event.preventDefault();
		var candidate = normalise(wordInput.value);
		var error = "";
		if (!/^[\p{L}\p{M}\p{N} '\-]*$/u.test(candidate)) error = "Use letters and numbers only.";
		else if (characters(candidate).filter(isLetter).length < 3) error = "Type a word with at least 3 letters.";
		$("word_error").textContent = error;
		if (error) { wordInput.focus(); return; }

		word = candidate;
		wordInput.value = "";
		var chars = characters(word);
		drawTiles($("word_display"), chars, blankPositions(chars), false);
		active(1 - asker);
		show(guess);
		wordInput.blur();
	});

	guess.addEventListener("submit", function (event) {
		event.preventDefault();
		if (!word || guess.hidden) return;
		var answer = normalise(answerInput.value);
		if (!answer) {
			$("answer_error").textContent = "Type your answer first.";
			answerInput.focus();
			return;
		}

		var answerer = 1 - asker;
		var correct = answer === word;
		if (correct) scores[answerer] += 1;
		renderTurn();

		var chars = characters(word);
		drawTiles($("solution"), chars, blankPositions(chars), true);
		$("verdict").textContent = correct ? "Correct!" : "Not quite.";
		result.className = correct ? "right" : "wrong";
		$("verdict_detail").textContent = correct
			? "A point for " + names[answerer] + "."
			: names[answerer] + " answered \u201c" + answer + "\u201d. No point this time.";
		answerInput.blur();
		show(result);
		$("next").focus({ preventScroll: true });
	});

	$("next").addEventListener("click", function () {
		asker = 1 - asker;
		startTurn();
	});

	reveal.addEventListener("click", function () {
		setHidden(reveal.getAttribute("aria-pressed") === "true");
	});

	startTurn();
})();
