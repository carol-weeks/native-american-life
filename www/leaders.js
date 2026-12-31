// SPDX-License-Identifier: AGPL-3.0-or-later
// Native American Life: famous chiefs and leaders, and what animals mean to different nations.
// Copyright (C) 2026 Carol and Josh (jhdrummer3).
// Every animal meaning names the nation, or the storytellers, it comes from.
"use strict";

var CHIEF_NOTE = "Chief is an English word. Each nation chose its leaders in its own way. Many had several leaders at once: some for peace, some for war, and some for prayer. A leader usually led by example, and people were free to follow or not.";
// id, name, nation, years, facts, story in the library
var CHIEFS = [
  ["joseph", "Chief Joseph", "Nez Perce", "1840 to 1904", [
    "He was born in the Wallowa Valley, in what is now Oregon. His people call themselves Nimiipuu.",
    "His father, Old Joseph, refused to sign a treaty that gave the valley away. Before he died, he asked his son never to sell the land that held his bones.",
    "In 1877 the army ordered the families to leave. Several bands went toward Canada, on a journey of more than 1,000 miles, with soldiers behind them.",
    "Joseph was not the only leader. Other chiefs, such as Looking Glass and White Bird, led much of the fighting. Joseph cared for the camp and the families.",
    "The journey ended at Bear Paw, in Montana, on October 5, 1877, about 40 miles from Canada. Some people did escape across the border.",
    "His famous words end with, I will fight no more forever. They came to us through a translator and an army officer who wrote them down, so nobody knows his exact words.",
    "His people were sent to Kansas and then to Oklahoma, where many died. In 1885 they were allowed back to the Northwest, but Joseph was never given his valley again. He asked for it all his life."], "hero-chief-joseph"],
  ["sittingbull", "Sitting Bull", "Hunkpapa Lakota", "about 1831 to 1890", [
    "His Lakota name is Tatanka Iyotake. It means a buffalo bull sitting down, one who will not be moved.",
    "He was born near the Grand River, in what is now South Dakota. He hunted his first buffalo when he was 10.",
    "He was a holy man as well as a leader. In 1876, before the Battle of the Little Bighorn, he had a vision of soldiers falling into the camp.",
    "Lakota, Cheyenne and Arapaho fighters won that battle. Sitting Bull was its spiritual leader, and did not command the fighting.",
    "In 1877 he led his people to Canada. Hunger brought them back, and he surrendered in 1881.",
    "In 1885 he traveled with Buffalo Bill's Wild West show. He became friends with Annie Oakley, and called her Little Sure Shot.",
    "On December 15, 1890, police came to arrest him at Standing Rock, because officials feared the Ghost Dance, a new prayer movement. He was killed in the struggle."], "hero-sitting-bull"],
  ["crazyhorse", "Crazy Horse", "Oglala Lakota", "about 1840 to 1877", [
    "His Lakota name is Tasunke Witko. The name was his father's before him.",
    "He was a quiet man who gave away much of what he had, and he was known for great courage.",
    "He was one of the leaders at the Battle of the Little Bighorn in 1876.",
    "In May 1877, with his people cold and hungry, he came in to Fort Robinson, in Nebraska.",
    "He died there on September 5, 1877, stabbed by a soldier's bayonet when they tried to lock him up.",
    "No photograph is known for certain to show him."], "hero-crazy-horse"],
  ["redcloud", "Red Cloud", "Oglala Lakota", "about 1822 to 1909", [
    "His Lakota name is Mahpiya Luta.",
    "He led the fight against the army's forts on the Bozeman Trail, a road through Lakota hunting lands.",
    "The army left the forts, and Red Cloud signed the Fort Laramie Treaty in November 1868. It was one of the few wars that a Native nation won against the United States.",
    "After that he worked with words, and went to Washington to speak for his people. He stayed out of the war of 1876.",
    "He died on December 10, 1909, on the Pine Ridge Reservation in South Dakota."], "hero-red-cloud"],
  ["wolfknife", "Little Wolf and Dull Knife", "Northern Cheyenne", "1878, the journey home", [
    "These two chiefs are remembered together. Dull Knife was also called Morning Star.",
    "In 1877 their people were sent from the north to what is now Oklahoma. Many became sick there, and there was little food.",
    "In September 1878 about 300 people, most of them women, children and elders, set out to walk home. Soldiers chased them the whole way.",
    "The two groups parted in Nebraska. Dull Knife's group was locked up at Fort Robinson, and many were killed when they broke out in January 1879.",
    "Little Wolf's group reached Montana. The Northern Cheyenne have their own reservation there today."], "hero-little-wolf"],
  ["geronimo", "Geronimo", "Chiricahua Apache", "about 1829 to 1909", [
    "He is often called a chief, but he never was one. He was a healer, a holy man and a war leader.",
    "His Apache name, Goyaale, is usually explained as the one who yawns.",
    "Mexican soldiers killed his mother, his wife and his children. He fought for many years after that.",
    "He surrendered in September 1886, at Skeleton Canyon in Arizona. Thousands of soldiers had been looking for his small group.",
    "He was a prisoner of war for the rest of his life. In 1905 he rode in President Theodore Roosevelt's parade, and asked to go home to Arizona. The answer was no.",
    "He died at Fort Sill, Oklahoma, in February 1909."]],
  ["cochise", "Cochise", "Chiricahua Apache", "about 1805 to 1874", [
    "He was a chief of the Chiricahua Apache, in what is now southern Arizona.",
    "In 1861 a young army officer wrongly blamed him for taking a boy, and tried to hold him. Cochise escaped, but people were killed on both sides, and years of war began.",
    "He and his people lived safe among the rocks of the Dragoon Mountains, a place now called Cochise Stronghold.",
    "In 1872 he made peace with General Oliver Howard, with help from his friend Tom Jeffords. His people were given a reservation in their own mountains, but the government closed it a few years later.",
    "He died in 1874. His people and Tom Jeffords never told where he is buried."]],
  ["tecumseh", "Tecumseh", "Shawnee", "about 1768 to 1813", [
    "He was born in what is now Ohio.",
    "He believed that the land belonged to all Native nations together, so no single nation could sell it.",
    "He traveled great distances to ask many nations to join as one.",
    "In 1808 he and his brother Tenskwatawa, called the Prophet, started a town in Indiana known as Prophetstown.",
    "He was away when soldiers fought at the town in 1811, in the Battle of Tippecanoe.",
    "He joined the British in the War of 1812, and was killed on October 5, 1813, at the Battle of the Thames in Canada."]],
  ["pontiac", "Pontiac", "Odawa", "about 1720 to 1769", [
    "He was an Odawa leader from the Great Lakes. His name is also written Obwandiyag.",
    "In 1763 he led fighters from several nations against the British fort at Detroit. They kept it surrounded for about six months.",
    "Other nations took many British forts that same year.",
    "The war helped lead to the Royal Proclamation of 1763, a British order that settlers should stay east of the Appalachian Mountains.",
    "He was killed in 1769, near Cahokia in Illinois. The city of Pontiac, Michigan, has his name."]],
  ["quanah", "Quanah Parker", "Comanche", "about 1845 to 1911", [
    "His mother, Cynthia Ann Parker, was taken from a settler family when she was about nine. She grew up Comanche, and loved her Comanche family.",
    "Quanah became a leader of the Quahadi band, one of the last to stay free on the southern Plains.",
    "On June 2, 1875, his band came in to Fort Sill, in Oklahoma.",
    "The government named him principal chief of the Comanche. His people had not chosen one chief for everyone before.",
    "He became a rancher and a judge, and spoke for his people in Washington. He died on February 23, 1911."]],
  ["osceola", "Osceola", "Seminole", "about 1804 to 1838", [
    "He was a war leader in Florida, not a chief by birth. People followed him because of his courage and his words.",
    "He fought the plan to move the Seminole people from Florida to Oklahoma.",
    "In October 1837 he came to talk under a white flag of truce, and soldiers captured him anyway. Many Americans were angry about that trick.",
    "He died in January 1838, a prisoner at Fort Moultrie in South Carolina.",
    "Some Seminole people were never removed. Their families still live in Florida."]],
  ["johnross", "John Ross", "Cherokee", "1790 to 1866", [
    "He was principal chief from 1828 to 1866, longer than anyone else.",
    "He fought removal with letters, law courts and petitions, not with weapons.",
    "A small group signed the Treaty of New Echota without permission from the Cherokee government. Thousands of Cherokee people signed petitions against it, but the Senate passed it by one vote.",
    "In 1838 and 1839 the Cherokee were forced west, on the Trail of Tears. Thousands died, and John Ross's wife, Quatie, was one of them.",
    "In Oklahoma he helped his people build a new capital, schools and a government."]],
  ["mankiller", "Wilma Mankiller", "Cherokee Nation", "1945 to 2010", [
    "She was the first woman to be principal chief of the Cherokee Nation. She became chief in December 1985, won the election in 1987, and served until 1995.",
    "Her family name is an old Cherokee title for a person who guarded a village.",
    "Before she was chief, she helped the people of Bell, Oklahoma, bring water to their homes. Neighbors laid about 16 miles of pipe themselves.",
    "She worked for health clinics, jobs and schools.",
    "She received the Presidential Medal of Freedom in 1998, and her picture is on a United States quarter from 2022."]],
  ["seattle", "Chief Seattle", "Suquamish and Duwamish", "about 1786 to 1866", [
    "The city of Seattle, Washington, has his name. In his own language it sounds more like See-ahth.",
    "As a child he saw the ships of the English captain George Vancouver.",
    "He chose peace with the settlers, and signed the Treaty of Point Elliott in 1855.",
    "A famous speech about the land has his name on it. It was first printed in 1887, about 30 years later, from one listener's notes. Another version was written for a film in the 1970s. Nobody knows how much of it he really said."]],
  ["washakie", "Washakie", "Eastern Shoshone", "about 1804 to 1900", [
    "He led the Eastern Shoshone for about 50 years.",
    "He signed treaties at Fort Bridger in 1863 and 1868. The second one kept the Wind River country in Wyoming for his people. They still live there.",
    "He chose to work with the United States as a friend, to protect his people's land.",
    "He died in February 1900, and the army buried him with military honors. The town of Fort Washakie has his name."]],
  ["plentycoups", "Plenty Coups", "Crow", "about 1848 to 1932", [
    "He was a chief of the Crow, who call themselves Apsaalooke, in Montana.",
    "A coup was a brave act, such as touching an enemy and getting away. His name means that he had many.",
    "He told young people that education was their strongest tool.",
    "In 1921 he was chosen to stand for all Native nations when the Unknown Soldier was buried at Arlington. He laid down his own war bonnet and coup stick there, and prayed for peace.",
    "He gave his home and land to be a park for all people. It is a Montana state park today."]],
  ["standingbear", "Standing Bear", "Ponca", "about 1829 to 1908", [
    "In 1877 the Ponca were forced from Nebraska to what is now Oklahoma. Many died, and one of them was Standing Bear's son.",
    "His son had asked to be buried at home. Standing Bear set out in winter to carry him there, and was arrested.",
    "In 1879 he went to court. Through his interpreter, Susette La Flesche, he said that his hand was not the same color as the judge's, but if you pierce it, he would feel pain, and the blood would be the same color.",
    "The judge, Elmer Dundy, ruled that an Indian is a person under the law. It was the first time a federal court had said so.",
    "Standing Bear was set free, and buried his son near the Niobrara River."]],
  ["manuelito", "Manuelito", "Navajo", "about 1818 to 1893", [
    "He was a war leader of the Navajo, who call themselves Dine.",
    "In 1864 the army forced thousands of Navajo people to walk hundreds of miles to Bosque Redondo, in New Mexico. This is called the Long Walk. Manuelito refused to go.",
    "In 1866, with his people starving, he surrendered.",
    "He was one of the leaders who signed the treaty of 1868. It let the Navajo go home, to land between their sacred mountains.",
    "He is remembered for telling his people that education is a ladder. A Navajo scholarship has his name."]]
].map(function (x) { return { id: x[0], name: x[1], nation: x[2], years: x[3], facts: x[4], story: x[5] || "" }; });

var ANIMAL_NOTE = "One animal can mean different things to different nations, and even to two families. So each meaning here says whose it is. Some teachings are private, and those are left out. Clans and animal helpers are family and holy matters, not something to pick from a list.";
// id, name, [whose, meaning], story in the library
var ANIMALS = [
  ["eagle", "Eagle", [["Anishinaabe", "The eagle stands for love, in the Seven Grandfather Teachings. It flies highest, and carries prayers."], ["Haudenosaunee", "The eagle sits at the top of the Tree of Peace, and warns the people of danger."], ["Tlingit", "Every person belongs to one of two halves, Eagle or Raven. The two halves keep each other in balance."], ["Zuni", "The eagle is the guardian of the sky above."]], "powers-why-hermit-thrush-is-so-shy"],
  ["buffalo", "Buffalo", [["Lakota", "The buffalo is a relative who gives food, clothing and shelter. White Buffalo Calf Woman brought the people their sacred pipe, so a white buffalo calf is holy."], ["Anishinaabe", "The buffalo stands for respect, because it gives everything it has so that people can live."]], "east-the-buffalo-and-the-field-mouse"],
  ["bear", "Bear", [["Anishinaabe", "The bear stands for courage. A mother bear is brave for her cubs."], ["Oneida", "People of the Bear Clan are known as healers. In the story, a bear clan woman was kind to a sick old man, and learned the medicines from him."], ["Zuni", "The bear is the guardian of the west."], ["Navajo", "The bear is very powerful, with a power to heal. It is treated with great respect and left alone."]], "powers-how-the-woman-overcame-the-bear"],
  ["wolf", "Wolf", [["Anishinaabe", "The wolf stands for humility. It lives for its pack, and not only for itself."], ["Oneida", "People of the Wolf Clan are known as pathfinders, who guide the others."], ["Cherokee", "The wolf is the hunter and watchdog of Kanati, the first hunter. The Wolf Clan was the largest clan."], ["Zuni", "The wolf is the guardian of the east."]], "mooney-the-rabbit-and-the-tar-wolf"],
  ["turtle", "Turtle", [["Haudenosaunee", "The earth was made on a turtle's back, so many people call North America Turtle Island."], ["Oneida", "People of the Turtle Clan are known as keepers of the earth."], ["Anishinaabe", "The turtle stands for truth."], ["Cherokee", "In the story, the terrapin wins a race against the rabbit by being clever, with help from his family."]], "mooney-how-the-terrapin-beat-the-rabbit"],
  ["beaver", "Beaver", [["Anishinaabe", "The beaver stands for wisdom, because it uses the gift it was given and builds for its family."], ["Haudenosaunee", "The beaver is one of the clans of the water."]], "east-the-eagle-and-the-beaver"],
  ["raven", "Raven", [["Tlingit", "Raven is clever, hungry and full of tricks, and he changed the world. In a famous story he set free the stars, the moon and the sun. Raven is also one of the two halves of the people."], ["Cherokee", "The raven was the first to try to bring fire to the world. The heat scorched his feathers black."]], "mooney-the-first-fire"],
  ["coyote", "Coyote", [["Navajo", "Coyote is a trickster, and a holy being too. His mistakes teach people how to behave. His stories are told only in winter."], ["Dakota", "In the story, the coyote is even more clever than Iktomi, the trickster who catches him."]], "zit-iktomi-and-the-coyote"],
  ["owl", "Owl", [["Navajo", "The owl is a messenger, and its message can be a warning."], ["Cherokee", "When the world was new, the owl stayed awake for seven nights. As a gift, it can see in the dark."], ["A kind habit", "In many nations, some families do not like to see owls, because they bring news of death. Ask first before you give someone an owl picture or toy."]], "mooney-the-owl-gets-married"],
  ["horse", "Horse", [["Lakota", "The horse is called sunka wakan, often explained as holy dog. Before horses came, dogs pulled the loads. Some say that horses were a gift from the Thunder Beings."], ["Blackfeet", "The old name for the horse means elk dog: as big as an elk, and helpful like a dog."], ["Nez Perce", "Horses were wealth, freedom and pride. The Nez Perce were famous for raising fine ones."]]],
  ["deer", "Deer", [["Cherokee", "Little Deer, the chief of the deer, listens to find out if a hunter has asked pardon. A hunter who does not ask gets pain in his joints. So the deer teaches thanks and respect."], ["Haudenosaunee", "The deer is one of the clans of the land."]], "mooney-how-the-deer-got-his-horns"],
  ["salmon", "Salmon", [["Lummi and other Northwest nations", "The salmon gives itself so that people can eat. The first salmon of the year is welcomed with thanks. Its bones go back to the water, so that the salmon will return."]], "john-the-lost-salmon-run"],
  ["whale", "Killer whale", [["Tlingit", "In the story, a carver named Naatsilanei made the first killer whale out of wood. He told it to help people and never to harm them. The Dakhl'aweidi clan has the killer whale as its crest."]]],
  ["hummingbird", "Hummingbird", [["Hopi", "In the story, a toy hummingbird comes to life and flies to ask for rain, and saves two hungry children and their village. So the hummingbird is tied to rain and growing."], ["Cherokee", "A hummingbird was small and quick enough to bring the tobacco back, when all the bigger animals had failed."]], "mooney-how-they-brought-back-the-tobacco"],
  ["spider", "Spider", [["Cherokee", "The water spider carried the first fire home, in a little bowl on her back. The smallest one did what the strong ones could not."], ["Navajo", "Spider Woman taught the people how to weave."], ["Lakota and Dakota", "Iktomi, the spider trickster, is always scheming. His stories show what not to do."]], "zit-iktomi-and-the-ducks"],
  ["rabbit", "Rabbit", [["Cherokee", "The rabbit is the trickster. He is boastful and full of mischief, and his tricks often go wrong."], ["Dakota", "In the story, Manstin the rabbit is kind and a little foolish, and goes out to see the world."]], "zit-manstin-the-rabbit"],
  ["dog", "Dog", [["Haudenosaunee", "The dog is a true friend: a companion by day, and a guard by night. In the story, dogs saved a hurt hunter."], ["Lakota", "Before there were horses, the dog carried the camp from place to place."]], "powers-why-the-indian-loves-his-dog"],
  ["crow", "Crow", [["Haudenosaunee", "The crow says that he brought the first corn, in his ear, as a gift from the Great Spirit. That is why he takes his share."]], "powers-why-crows-are-poor"],
  ["robin", "Robin", [["Haudenosaunee", "The robin is a friend to people. In the story, he fanned a fire to save a sick hunter, and the heat turned his breast red."]], "powers-how-the-robin-burned-his-breast"],
  ["redbird", "Redbird, or cardinal", [["Cherokee", "The redbird is the daughter of the Sun."]], "mooney-the-daughter-of-the-sun"],
  ["rattlesnake", "Rattlesnake", [["Cherokee", "The rattlesnake is the chief of the snakes, feared and respected. The old story says that he is kind, and does not bite if nobody disturbs him."]], "mooney-the-daughter-of-the-sun"],
  ["buzzard", "Buzzard", [["Cherokee", "The Great Buzzard flew over the new, soft earth. His wings struck the ground, and made the valleys and the mountains."]], "mooney-how-the-world-was-made"],
  ["lion", "Mountain lion", [["Zuni", "The mountain lion is the guardian of the north, and a helper of hunters."], ["Cherokee", "The panther stayed awake for seven nights when the world was new, so it can see in the dark."]], "mooney-how-the-world-was-made"],
  ["badger", "Badger", [["Zuni", "The badger is the guardian of the south."], ["Dakota", "In the story, father badger shares his food with a hungry bear, even when it is not wise. It is a story about giving, and about greed."]], "zit-the-badger-and-the-bear"],
  ["hornedtoad", "Horned toad", [["Navajo", "The horned toad is called grandfather. In the story he stood up to Lightning and was not hurt, so he stands for protection. He is treated gently."]]]
].map(function (x) { return { id: x[0], name: x[1], means: x[2], story: x[3] || "" }; });
