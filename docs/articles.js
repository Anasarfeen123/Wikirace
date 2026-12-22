// Well-known articles, so a race never starts or ends on a page nobody has heard of.
// `npm run check-articles` confirms each is a real article under exactly this title.
export const ARTICLES = `
Physics|Chemistry|Evolution|DNA|Black hole|Neuroscience|Periodic table|Penicillin|Volcano|Earthquake|Moon|Mars|Gravity|Vaccine|Dinosaur
Ancient Rome|World War II|Renaissance|French Revolution|Industrial Revolution|Cold War|Middle Ages|Vikings|Samurai|Napoleon|Cleopatra|Ottoman Empire|Titanic|Silk Road|Mughal Empire
Star Wars|The Beatles|Marvel Comics|Minecraft|Pokémon|Super Mario|Harry Potter|Jazz|Netflix|Anime|Batman|Shah Rukh Khan|A. R. Rahman|Taylor Swift|Sherlock Holmes
Mount Everest|Amazon River|Sahara|Pacific Ocean|Alps|Antarctica|Greenland|Grand Canyon|Himalayas|Nile|Great Barrier Reef|Iceland|Madagascar|Chennai|Tokyo|Venice|Taj Mahal|Eiffel Tower
Artificial intelligence|Internet|Smartphone|Cryptography|Robotics|Linux|Silicon Valley|SpaceX|Python (programming language)|Bicycle|Clock|Steam engine|Alan Turing|ISRO
Banana|Coffee|Chocolate|Pizza|Biryani|Potato|Honey|Salt|Sushi|Tea
Cat|Octopus|Penguin|Tiger|Honey bee|Blue whale|Elephant|Shark
Chess|Cricket|Association football|Olympic Games|Yoga|Marathon|Rubik's Cube|Sumo|Formula One
Mona Lisa|William Shakespeare|Piano|Origami|Leonardo da Vinci|Vincent van Gogh|Lego|Umbrella|Piracy|Money
`.trim().split(/[|\n]/);
