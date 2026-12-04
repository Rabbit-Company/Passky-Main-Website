const questions = {
	"I have forgotten my username. Where can I find it?":
		"Select 'Forgot username?' on the sign in screen of any Passky app, choose your server and enter your email address. You will get an email with every username registered with that address.",
	"I have forgotten my master password. Can you recover it?":
		"No. Your master password never leaves your device and it is the only way to open your vault, so neither we nor the server can recover it or your data. Keep it somewhere safe, for example written down at home.",
	"Does my Passky 8 account work with Passky 10?":
		"Yes. Sign in with your usual username and master password. Passky 10 then offers to upgrade your account security, which adds stronger key derivation and tamper protection for every item. Sharing needs the upgrade, and after it apps older than version 10 can no longer sign in to your account, so update all your devices first.",
	"Which Passky Server version does Passky 10 need?":
		"Passky Server 10.1 or newer. The official servers in Europe and America already run it. If you host your own server, update it before you update your apps.",
	"How does Passky encrypt my data?":
		"Argon2id turns your master password into your keys on your device. Every item is encrypted with XChaCha20-Poly1305 before it leaves your device, and shared folders are protected with X25519 together with post-quantum ML-KEM-768. The server only ever stores encrypted data.",
	"What happens when my Premium account expires?":
		"You can still view, edit and delete everything in your vault, but you can not add new items while you are over the limit of the free plan.",
	"Is self-hosting free?":
		"Yes. Passky Server is open source, and on your own server you choose every limit yourself without a license key. The <a class='text-blue-400' href='configurator.html'>configurator</a> writes its settings for you.",
	"Why do you call Passky unbloated?":
		"Passky does one job, keeping your logins and keys safe, and leaves out everything else. The apps contain no ads or tracking, and the whole server is under 8000 lines of code, small enough for anyone to read and check.",
};

let faqHtml = "";
for (let i = 0; i < Object.keys(questions).length; i++) {
	faqHtml +=
		"<div class='pt-6'><dt class='text-lg'><button id='faq-btn-" +
		i +
		"' type='button' class='focus:outline-hidden text-left w-full flex justify-between items-start text-gray-400' aria-controls='faq-0' aria-expanded='false'><span class='font-medium text-gray-400'>" +
		Object.keys(questions)[i] +
		"</span><span class='ml-6 h-7 flex items-center'><svg id='faq-icon-" +
		i +
		"' class='rotate-0 h-6 w-6 transform' xmlns='http://www.w3.org/2000/svg' fill='none' viewBox='0 0 24 24' stroke='currentColor' aria-hidden='true'><path stroke-linecap='round' stroke-linejoin='round' stroke-width='2' d='M19 9l-7 7-7-7' /></svg></span></button></dt><dd class='hidden mt-2 pr-12' id='faq-ans-" +
		i +
		"'><p class='text-base text-gray-500'>" +
		Object.values(questions)[i] +
		"</p></dd></div>";
}

document.getElementById("faq-div").innerHTML = faqHtml;

for (let i = 0; i < Object.keys(questions).length; i++) {
	document.getElementById("faq-btn-" + i).addEventListener("click", () => {
		if (document.getElementById("faq-ans-" + i).className == "hidden mt-2 pr-12") {
			document.getElementById("faq-ans-" + i).className = "mt-2 pr-12";
			document.getElementById("faq-icon-" + i).setAttribute("class", "rotate-180 h-6 w-6 transform");
		} else {
			document.getElementById("faq-ans-" + i).className = "hidden mt-2 pr-12";
			document.getElementById("faq-icon-" + i).setAttribute("class", "rotate-0 h-6 w-6 transform");
		}
	});
}
