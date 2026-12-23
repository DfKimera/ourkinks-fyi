# OurKinks.fyi

The idea is that users are able to input their kinks and interests, with all the nuance around gender presentations and preferences, interests vs. experience, etc, and from there, be able to share and compare their lists with another user. The objective is that, by comparing lists, both users are able to see where are their biggest matches, mismatches, (in)compatibilities, points of attention, etc.

The tool should have a couple key features:
- A UI for me / an admin to update the list of kinks, categories and configure the parameters in the tool
- A UI for the user to input their profile
- A system that enables the user to share their profile in a public URL, optionally protected by password
- A system that compares two profiles in public URLs, and show where they're compatible.

The user profiles should have the following:
- Name / Alias -> recommend users to never use their real name, and instead use an alias/nickname
- Gender: 
	- input for cis/trans, male/female, agender, genderfluid, gender non-confirming, non-binary, gender questioning, intersex. These should all be multiple-choice checkboxes.
	- input for Gender Presentation(s): input 1 or more points in a spectrum between hyper masculine and hyper feminine, with androgynous marked in the middle.
	- input for comments
- Sexual orientation: asexual, demisexual, homosexual, heterosexual, bisexual, pansexual, polysexual, queer, T4T. This should be multiple-choice checkboxes
	- input for comments
- Preference for gender presentation: four options to input ranges in the the Gender Presentation spectrum
	- Preferred
	- Accepted
	- Willing to try
	- Not accepted
	- input for comments

- Dominance
	- Absolute Dominant
	- Switchy Dom
	- Switch
	- Switchy Submissive
	- Absolute Submissive
	- user should be able to select multiple, and input for each input, pick if this applies for a specific gender presentation (masculine, feminine, enby/androgynous)
	- input for comments

- Preferred Position
	- Absolute Top
	- Switchy Top
	- Switch
	- Switchy Submissive
	- Absolute Submissive
	- user should be able to select multiple, and input for each input, pick if this applies for a specific gender presentation
	- input for comments

- Fantasies, Kinks, Fetishes (see `initial-kink-list.txt`)
	- Grouped by category
	- Inputs for (color coded in a spectrum):
		- Interest
			- 0 - No interest, likely a limit
			- 1 - I'm game, maybe a service
			- 2 - I like it, bring it on
			- 3 - Yeah, I'm hard / wet thinking about it
			- 4 - A favorite / primary one, please let's do this
			- 5 - Want to keep playing? This should be on the menu
			- N/A - Does not apply to you or your gender (as you identify)
		- Experience
			- 0 - No experience
			- 1 - Tried once or twice
			- 2 - Tried a couple times
			- 3 - Do it occasionally
			- 4 - Do this regularly
			- 5 - Always doing this
		- Willingness to do/try
			- 0 - No interest
			- 1 - Maybe, as service
			- 2 - I'm OK with it
			- 3 - I'd like to do/try it
			- 4 - I'm really wishing to do/try it
			- 5 - I can't wait to do/try it
		- Soft/Hard Limit?
			- No answer / Soft Limit / Hard Limit
		- Preference on Position
			- Top, Bottom, Both, Unsure, Neither, N/A
		- Preference on Gender Presentation of Partner (multiple)
			 (masculine, feminine, enby/androgynous)
		- Comments / Notes
	- The input interface should let users either go through all of them one by one, or search and add them manually.
	- There should always be the option to not input something. It will not show on their profile, and if searched manually, will indicate that the user did not input


- Body map - Touch
	- A display of a human body, front and back. Users can color the main segments as one of the following colors:
		- Red -> absolutely do not touch
		- Yellow -> ask first
		- Green -> go ahead
		- Dark Green -> please touch
	- The body is segmented as:
		- Head
			- Hair
			- Forehead
			- Cheeks
			- Nose
			- Mouth
		- Torso
			- Chest
			- Stomach
			- Sides
			- Upper Back
			- Lower Back
			- Pubic Area
			- Buttocks
			- Genitals
		- Arms
			- Biceps
			- Forearms
			- Wrists
			- Hands
		- Legs
			- Thighs
			- Calves
			- Knees
			- Ankles
			- Feet
			- Soles
	- Users should also be able to freely paint around areas in the map, on top of the segments

- Body map - Pain
	- The same body map, except for pain play


- Safety Protocols (STIs, Testing, Condoms, Pregnancy) (free text)
- Aftercare (free text)
- Medical issues / medications (free text)
- Triggers (free text)


- Functional requirements
	- A profile should be able to be stored/represented as a JSON at all times, and exported/reimported
	- Profiles are saved in the database and encrypted using an assymetric key. The user's admin URL contains the private key, and the shareable URL contains a share key
	- A profile can have more than one shared URL; a share key is a public key and a salt/identifier, encrypted with the private key. Only the salt/identifier is saved in the databse
	- The public/private keys are never shared in the database
	- Shared URLs are composed of a profile ID (UUIDv4 with cryptographically safe generation) and a share key
	- Comparison URLs are composed of both profile IDs and share keys, never the private keys
	- Upon registration, the user should get the option to copy a text template that shows their management link and share link
	- Users should also get the option to add a password for their management link, and a password for each shared URL. These passwords are stored as safe hashes in the database, but are not part of the key set up, only added security for leaked URLs.

- Development requirements:
	- Laravel application with decoupled front-end
	- Idiomatic, clean Laravel with API layer as interface with the front-end
	- Front-end should be self-contained and work offline with an export and the appropriate keys
	- Layered, flexible approach to keep data formats forwards and backwards compatible, and the complex bits (cryptography, data hierarchy) cleanly separated
	- Use atomic commits when pushing
	- Commits should never contain Claude as co-author
	- English text in the system, documentation and commit messages should be simple, clear and concise - use ASD-STE100 standard via a skill
