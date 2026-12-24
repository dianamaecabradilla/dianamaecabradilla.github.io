// The Filipino Cookbook API, rebuilt in the browser so the demos work without PHP or MySQL.
// Routes, checks, messages and rows match the real project. Added dishes last until the page reloads.
const CookbookApi = (() => {
const CATEGORIES = [[1, "Appetizer"], [2, "Dessert"], [3, "Grilled Dish"], [4, "Main Dish"], [5, "Noodle Dish"], [6, "Soup"], [7, "Vegetable Dish"]];
const ORIGINS = [[1, "Bacolod"], [2, "Bicol Region"], [3, "Ilocos Region"], [4, "Philippines"]];
const INGREDIENTS = [[1, "Annatto oil"], [2, "Bagoong"], [3, "Banana blossom"], [4, "Bay leaves"], [5, "Beef shank"], [6, "Bell pepper"], [7, "Bitter melon"], [8, "Bone marrow"], [9, "Cabbage"], [10, "Calamansi juice"], [11, "Canton noodles"], [12, "Carrots"], [13, "Chicken"], [14, "Chicken or pork"], [15, "Chili peppers"], [16, "Coconut cream"], [17, "Coconut milk"], [18, "Cooking oil"], [19, "Corn"], [20, "Crushed ice"], [21, "Dried taro leaves"], [22, "Egg"], [23, "Eggplant"], [24, "Evaporated milk"], [25, "Fish sauce"], [26, "Garlic"], [27, "Ginger"], [28, "Green chili"], [29, "Green papaya"], [30, "Ground pork"], [31, "Ground rice"], [32, "Kangkong"], [33, "Kaong"], [34, "Leche flan"], [35, "Lemongrass"], [36, "Liver"], [37, "Malunggay leaves"], [38, "Nata de coco"], [39, "Okra"], [40, "Onion"], [41, "Oxtail or beef"], [42, "Peanut sauce"], [43, "Pechay"], [44, "Peppercorn"], [45, "Pork"], [46, "Pork belly"], [47, "Pork, shrimp, or fish"], [48, "Potatoes"], [49, "Radish"], [50, "Raisins"], [51, "Salt"], [52, "Shrimp"], [53, "Shrimp paste"], [54, "Soy sauce"], [55, "Spring roll wrapper"], [56, "Squash"], [57, "String beans"], [58, "Sweet beans"], [59, "Sweetened banana"], [60, "Tamarind mix"], [61, "Tomato"], [62, "Tomato sauce"], [63, "Ube ice cream"], [64, "Vinegar"]];
// id, name, category id, origin id, instructions, ingredient ids
const FOODS = [
  [1, "Adobo", 4, 4, "Marinate the meat with soy sauce, vinegar, garlic, bay leaves, and peppercorn. Simmer until the meat becomes tender and the sauce is reduced.", [14, 54, 64, 26, 4, 44, 18]],
  [2, "Sinigang", 6, 4, "Boil the meat or seafood with tomatoes. Add tamarind mix and vegetables, then simmer until cooked.", [47, 60, 61, 49, 57, 32, 28]],
  [3, "Kare-Kare", 4, 4, "Boil the meat until tender. Add peanut sauce, ground rice, and vegetables. Serve with bagoong.", [41, 42, 23, 57, 3, 31, 2]],
  [4, "Tinola", 6, 4, "Saute garlic, onion, and ginger. Add chicken and fish sauce. Pour water and simmer, then add papaya and malunggay.", [13, 27, 26, 40, 29, 37, 25]],
  [5, "Bicol Express", 4, 2, "Saute garlic and onion. Add pork, shrimp paste, coconut milk, and chili peppers. Simmer until the sauce thickens.", [45, 17, 53, 26, 40, 15]],
  [6, "Pinakbet", 7, 3, "Saute tomato, garlic, and onion. Add vegetables and shrimp paste, then cook until vegetables are tender.", [56, 23, 7, 57, 39, 61, 53]],
  [7, "Laing", 7, 2, "Cook dried taro leaves in coconut milk with garlic, onion, ginger, chili, and shrimp paste until creamy.", [21, 17, 16, 26, 40, 27, 15, 53]],
  [8, "Menudo", 4, 4, "Saute garlic and onion. Add pork and liver, then simmer with tomato sauce, potatoes, carrots, and raisins.", [45, 36, 48, 12, 62, 26, 40, 50]],
  [9, "Afritada", 4, 4, "Saute garlic and onion. Add meat, tomato sauce, potatoes, carrots, and bell pepper. Simmer until cooked.", [14, 62, 48, 12, 6, 26, 40]],
  [10, "Pancit Canton", 5, 4, "Saute garlic, onion, meat, and shrimp. Add vegetables, soy sauce, and noodles. Cook until noodles are tender.", [11, 14, 52, 9, 12, 54, 26, 40]],
  [11, "Lumpiang Shanghai", 1, 4, "Mix ground pork, vegetables, and egg. Wrap in spring roll wrappers and deep-fry until golden brown.", [30, 12, 40, 26, 22, 55, 18]],
  [12, "Lechon Kawali", 4, 4, "Boil pork belly with spices until tender. Dry the pork, then deep-fry until crispy.", [46, 51, 44, 4, 26, 18]],
  [13, "Chicken Inasal", 3, 1, "Marinate chicken in calamansi, vinegar, garlic, ginger, and lemongrass. Grill while brushing with annatto oil.", [13, 10, 64, 26, 27, 35, 1]],
  [14, "Bulalo", 6, 4, "Boil beef shank and bone marrow until tender. Add corn and vegetables, then simmer before serving.", [5, 8, 19, 9, 43, 40, 44]],
  [15, "Halo-Halo", 2, 4, "Layer sweet ingredients in a glass. Add crushed ice, evaporated milk, leche flan, and ube ice cream.", [20, 24, 59, 58, 38, 33, 34, 63]]
];

const TOKEN = "demo-token";
const BASE = "http://localhost/filipino-cookbook-api/public/api";

const nameOf = (rows, id) => rows.find((row) => row[0] === id)?.[1];
const validId = (value) => value !== "" && Number.isFinite(Number(value)) && Math.trunc(Number(value)) > 0;
const fail = (status, message) => ({ status, data: { status: "error", message } });
const ok = (data) => ({ status: 200, data });

function toFood([id, name, category, origin, instructions, ingredients]) {
  return {
    food_id: id,
    food_name: name,
    category_name: nameOf(CATEGORIES, category),
    origin_name: nameOf(ORIGINS, origin),
    instructions,
    ingredients: ingredients.map((i) => nameOf(INGREDIENTS, i)).sort((a, b) => a.localeCompare(b)),
  };
}

function foodsBy(rows, label, id, matches) {
  if (!validId(id)) return fail(400, `Invalid ${label} id. It must be a positive integer.`);
  const key = Math.trunc(Number(id));
  if (!nameOf(rows, key)) return fail(404, `${label[0].toUpperCase()}${label.slice(1)} not found.`);
  const found = FOODS.filter((food) => matches(food, key)).map(toFood);
  if (!found.length && label === "ingredient") return fail(404, "No foods found containing that ingredient.");
  return ok(found);
}

function addFood(body) {
  let input;
  try {
    input = JSON.parse(body);
  } catch {
    input = null;
  }
  for (const field of ["food_name", "category_id", "origin_id", "instructions", "ingredient_ids"]) {
    if (input?.[field] == null) return fail(400, `Missing required field: ${field}`);
  }
  const name = String(input.food_name).trim();
  const instructions = String(input.instructions).trim();
  if (!name || [...name].length > 100) return fail(400, "food_name must be between 1 and 100 characters.");
  if (!instructions) return fail(400, "instructions cannot be empty.");
  if (!validId(input.category_id) || !validId(input.origin_id)) {
    return fail(400, "category_id and origin_id must be positive integers.");
  }
  const ids = input.ingredient_ids;
  if (!Array.isArray(ids) || !ids.length) return fail(400, "ingredient_ids must be a non-empty array.");
  if (!ids.every(validId)) return fail(400, "ingredient_ids must contain only positive integers.");

  const category = Number(input.category_id);
  const origin = Number(input.origin_id);
  const numbers = ids.map(Number);
  if (
    !nameOf(CATEGORIES, category) || !nameOf(ORIGINS, origin) ||
    !numbers.every((id) => nameOf(INGREDIENTS, id)) || new Set(numbers).size !== numbers.length
  ) {
    return fail(400, "Failed to add food. Check that category_id, origin_id, and ingredient_ids reference existing records.");
  }
  const id = Math.max(...FOODS.map((food) => food[0])) + 1;
  FOODS.push([id, name, category, origin, instructions, numbers]);
  return { status: 201, data: { status: "success", message: "Food added successfully.", food_id: id } };
}

function request(method, path, token, body) {
  if (token !== TOKEN) return fail(401, "Unauthorized access. Valid API token is required.");
  const [group, second, third] = path.split("/").filter(Boolean).map(decodeURIComponent);
  if (method === "POST" && group === "foods" && !second) return addFood(body);

  if (group === "foods") {
    if (!second) return ok(FOODS.map(toFood));
    if (second === "random") return ok(toFood(FOODS[Math.floor(Math.random() * FOODS.length)]));
    if (second === "search") {
      const term = (third ?? "").trim().toLowerCase();
      if (!term) return fail(400, "Search term cannot be empty.");
      const found = FOODS.filter((food) => food[1].toLowerCase().includes(term));
      return found.length ? ok(found.map(toFood)) : fail(404, "No foods matched your search.");
    }
    if (!validId(second)) return fail(400, "Invalid food id. It must be a positive integer.");
    const food = FOODS.find((row) => row[0] === Math.trunc(Number(second)));
    return food ? ok(toFood(food)) : fail(404, "Food not found");
  }
  if (group === "categories") {
    if (!second) return ok(CATEGORIES.map(([category_id, category_name]) => ({ category_id, category_name })));
    if (second === "counts") {
      return ok(CATEGORIES.map(([category_id, category_name]) => ({
        category_id, category_name, food_count: FOODS.filter((food) => food[2] === category_id).length,
      })));
    }
    return foodsBy(CATEGORIES, "category", second, (food, id) => food[2] === id);
  }
  if (group === "origins") {
    if (!second) return ok(ORIGINS.map(([origin_id, origin_name]) => ({ origin_id, origin_name })));
    return foodsBy(ORIGINS, "origin", second, (food, id) => food[3] === id);
  }
  if (group === "ingredients") {
    if (!second) return ok(INGREDIENTS.map(([ingredient_id, ingredient_name]) => ({ ingredient_id, ingredient_name })));
    return foodsBy(INGREDIENTS, "ingredient", second, (food, id) => food[5].includes(id));
  }
  return fail(500, "Not found.");
}

return { request, TOKEN, BASE };
})();
