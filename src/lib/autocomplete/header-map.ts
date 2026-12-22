import type { Language } from "./types";

const words = (text: string): string[] => text.split(/\s+/).filter(Boolean);

const LINQ = words("Select Where OrderBy OrderByDescending ThenBy GroupBy First FirstOrDefault Last Any All Sum Count Average Max Min ToList ToArray ToDictionary Distinct Skip Take Zip Aggregate Concat");

const C_HEADERS: Record<string, string[]> = {
  "stdio.h": words("printf fprintf sprintf snprintf scanf fscanf sscanf fgets fputs puts putchar getchar fopen fclose fread fwrite fseek ftell fflush perror remove rename FILE stdin stdout stderr EOF"),
  "stdlib.h": words("malloc calloc realloc free exit abort atoi atof atol strtol strtod rand srand qsort bsearch abs system getenv EXIT_SUCCESS EXIT_FAILURE"),
  "string.h": words("strlen strcpy strncpy strcat strncat strcmp strncmp strchr strrchr strstr strtok memcpy memmove memset memcmp strdup"),
  "math.h": words("sqrt pow sin cos tan atan atan2 floor ceil fabs log log10 exp fmod round M_PI"),
  "ctype.h": words("isalpha isdigit isalnum isspace isupper islower toupper tolower"),
  "time.h": words("time clock difftime strftime localtime gmtime mktime time_t clock_t CLOCKS_PER_SEC"),
  "stdint.h": words("int8_t int16_t int32_t int64_t uint8_t uint16_t uint32_t uint64_t intptr_t INT32_MAX UINT32_MAX"),
  "stdbool.h": words("bool true false"),
  "assert.h": words("assert"),
  "stddef.h": words("size_t ptrdiff_t NULL offsetof"),
};

const CPP_HEADERS: Record<string, string[]> = {
  ...C_HEADERS,
  iostream: words("cout cin cerr clog endl istream ostream"),
  string: words("string getline to_string stoi stol stod npos"),
  vector: words("vector"),
  map: words("map multimap"),
  unordered_map: words("unordered_map"),
  set: words("set multiset"),
  unordered_set: words("unordered_set"),
  algorithm: words("sort find count reverse min max swap copy fill unique lower_bound upper_bound binary_search for_each transform"),
  memory: words("shared_ptr unique_ptr weak_ptr make_shared make_unique"),
  numeric: words("accumulate iota gcd lcm"),
  cmath: words("sqrt pow sin cos floor ceil fabs log exp"),
  utility: words("pair make_pair move forward swap"),
  functional: words("function bind greater less plus"),
  optional: words("optional nullopt make_optional"),
};

/** Maps an import key (header, package, namespace, module path) to the symbols it unlocks. */
export const HEADER_MAP: Record<Language, Record<string, string[]>> = {
  c: C_HEADERS,
  cpp: { ...CPP_HEADERS, std: words("cout cin endl string vector map set sort") },
  go: {
    fmt: words("Println Printf Sprintf Sprint Sprintln Fprintf Errorf Print Scan Scanln Sscanf"),
    strings: words("Split Join Contains HasPrefix HasSuffix Repeat Replace ToUpper ToLower TrimSpace Fields Builder"),
    strconv: words("Itoa Atoi ParseFloat ParseInt FormatInt Quote"),
    sort: words("Ints Strings Slice Sort Search"),
    math: words("Sqrt Pow Abs Floor Ceil Max Min Pi Inf"),
    os: words("Args Exit Stdin Stdout Stderr ReadFile WriteFile Getenv"),
    errors: words("New Is As Unwrap"),
    bufio: words("NewReader NewScanner NewWriter"),
    time: words("Now Sleep Since Duration Second Millisecond Minute"),
    sync: words("WaitGroup Mutex RWMutex Once"),
  },
  rust: {
    "std::collections": words("HashMap HashSet BTreeMap BTreeSet VecDeque BinaryHeap"),
    "std::io": words("stdin stdout Read Write BufRead BufReader Result"),
    "std::fmt": words("Display Debug Formatter"),
    "std::rc": words("Rc Weak"),
    "std::sync": words("Arc Mutex RwLock mpsc"),
    "std::cell": words("RefCell Cell"),
    "std::cmp": words("min max Ordering Reverse"),
    "std::time": words("Duration Instant SystemTime"),
    "std::thread": words("spawn sleep JoinHandle"),
  },
  csharp: {
    System: words("Console Math String Convert DateTime TimeSpan Guid Environment Exception Random Array Action Func"),
    "System.Linq": LINQ,
    "System.Collections.Generic": words("List Dictionary HashSet Queue Stack LinkedList SortedDictionary KeyValuePair"),
    "System.Text": words("StringBuilder Encoding"),
    "System.IO": words("File Path Directory StreamReader StreamWriter"),
    "System.Threading.Tasks": words("Task Parallel"),
  },
  java: {
    "java.util.*": words("List ArrayList LinkedList Map HashMap TreeMap Set HashSet TreeSet Queue Deque ArrayDeque PriorityQueue Arrays Collections Optional Scanner Random Objects"),
    "java.util.stream.*": words("Stream Collectors IntStream"),
    "java.io.*": words("File BufferedReader InputStreamReader IOException PrintWriter"),
    "java.time.*": words("LocalDate LocalDateTime Duration Instant"),
    "java.math.*": words("BigInteger BigDecimal"),
  },
  javascript: {
    fs: words("readFileSync writeFileSync existsSync readdirSync mkdirSync promises"),
    path: words("join resolve basename dirname extname"),
    os: words("platform cpus homedir tmpdir"),
    readline: words("createInterface"),
    util: words("promisify inspect format"),
    "node:fs": words("readFileSync writeFileSync existsSync readdirSync mkdirSync promises"),
    "node:path": words("join resolve basename dirname extname"),
  },
  typescript: {},
};
HEADER_MAP.typescript = HEADER_MAP.javascript;

/** Strips `<`/`>` and `.*` noise so `java.util.List` also matches the `java.util.*` entry. */
function keyVariants(key: string): string[] {
  const parent = key.includes(".") ? `${key.slice(0, key.lastIndexOf("."))}.*` : key;
  return [key, parent];
}

/**
 * Symbols unlocked by the modules a notebook imports.
 * @param modules - Module keys from `findImports` across all cells.
 * @param language - Notebook language.
 * @returns Unique symbol labels from every recognized module.
 */
export function symbolsForModules(modules: string[], language: Language): string[] {
  const map = HEADER_MAP[language];
  const labels = modules.flatMap((m) => keyVariants(m).flatMap((k) => map[k] ?? []));
  return Array.from(new Set(labels));
}
