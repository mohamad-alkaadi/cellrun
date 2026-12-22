import type { Language } from "./types";

const words = (text: string): string[] => text.split(/\s+/).filter(Boolean);

const C_KEYWORDS = words("auto break case char const continue default do double else enum extern float for goto if inline int long register restrict return short signed sizeof static struct switch typedef union unsigned void volatile while bool true false NULL");
const CPP_KEYWORDS = words(`${"class namespace template typename using public private protected virtual override final new delete this nullptr constexpr noexcept try catch throw operator explicit friend mutable static_cast dynamic_cast reinterpret_cast const_cast decltype"} ${"auto break case char const continue default do double else enum extern float for goto if inline int long return short signed sizeof static struct switch typedef union unsigned void volatile while bool true false"}`);

/** Language keywords per language. */
export const KEYWORDS: Record<Language, string[]> = {
  c: C_KEYWORDS,
  cpp: CPP_KEYWORDS,
  go: words("break case chan const continue default defer else fallthrough for func go goto if import interface map package range return select struct switch type var true false nil iota"),
  rust: words("as async await break const continue crate dyn else enum extern false fn for if impl in let loop match mod move mut pub ref return self Self static struct super trait true type unsafe use where while"),
  csharp: words("abstract async await base bool break case catch char checked class const continue decimal default delegate do double else enum event false finally float for foreach if in int interface internal is lock long namespace new null object out override private protected public readonly record ref return sealed short static string struct switch this throw true try typeof uint ulong using var virtual void while yield"),
  java: words("abstract boolean break byte case catch char class const continue default do double else enum extends final finally float for if implements import instanceof int interface long new null package private protected public return short static super switch synchronized this throw throws true false try var void volatile while record"),
  javascript: words("async await break case catch class const continue debugger default delete do else export extends false finally for function if import in instanceof let new null return super switch this throw true try typeof undefined var void while with yield of"),
  typescript: words("abstract any as async await boolean break case catch class const continue declare default delete do else enum export extends false finally for function if implements import in instanceof interface keyof let namespace never new null number private protected public readonly return static string super switch this throw true try type typeof undefined unknown var void while yield"),
};

const JS_SYMBOLS = words("console parseInt parseFloat isNaN JSON Math Object Array String Number Boolean Date Map Set Promise Symbol RegExp Error setTimeout setInterval clearTimeout require process Buffer fetch structuredClone log error warn push pop shift unshift slice splice map filter reduce forEach find includes indexOf join split trim keys values entries stringify parse floor ceil round random max min abs sqrt then catch finally");

/** Common standard-library symbols per language (curated, zero dependencies). */
export const STDLIB: Record<Language, string[]> = {
  c: words("printf fprintf sprintf snprintf scanf fscanf sscanf puts putchar getchar gets fgets fputs fopen fclose fread fwrite fseek ftell fflush perror malloc calloc realloc free exit abort atoi atof atol strtol strtod rand srand qsort bsearch abs strlen strcpy strncpy strcat strncat strcmp strncmp strchr strrchr strstr strtok memcpy memmove memset memcmp sqrt pow sin cos tan floor ceil fabs log exp isalpha isdigit isspace toupper tolower time clock assert size_t FILE stdin stdout stderr EOF int8_t int16_t int32_t int64_t uint8_t uint32_t uint64_t"),
  cpp: words("cout cin cerr endl string vector map unordered_map set unordered_set list deque queue stack pair make_pair tuple array optional variant shared_ptr unique_ptr make_shared make_unique move forward sort find count accumulate reverse min max swap getline to_string stoi stod printf puts malloc free size_t std begin end push_back pop_back emplace_back insert erase size empty clear at front back"),
  go: words("fmt Println Printf Sprintf Sprint Sprintln Fprintf Errorf Print Scan Scanln Sscanf strings Split Join Contains HasPrefix HasSuffix Repeat Replace ToUpper ToLower TrimSpace Fields Builder strconv Itoa Atoi ParseFloat ParseInt FormatInt sort Ints Strings Slice math Sqrt Pow Abs Floor Ceil Max Min os Args Exit Stdin Stdout ReadFile errors New Is As bufio NewReader NewScanner NewWriter time Now Sleep Since Duration Second Millisecond sync WaitGroup Mutex make append len cap copy delete panic recover print println new string int int64 float64 bool byte rune error"),
  rust: words("println! print! eprintln! format! vec! panic! assert! assert_eq! write! writeln! todo! unimplemented! String Vec HashMap HashSet BTreeMap BTreeSet VecDeque Option Some None Result Ok Err Box Rc Arc RefCell Mutex Cell new from with_capacity push pop len is_empty iter into_iter map filter collect fold sum unwrap expect unwrap_or to_string to_owned clone as_str chars lines parse trim split join sort sort_by min max abs sqrt pow std io fmt stdin read_line i32 i64 u8 u32 u64 usize f64 bool char str"),
  csharp: words("Console WriteLine Write ReadLine ReadKey Math Sqrt Pow Abs Max Min Floor Ceiling Round String Format Join Split Contains Substring Replace Trim ToUpper ToLower StartsWith EndsWith IndexOf int long double float decimal bool char string object List Dictionary HashSet Queue Stack Array Tuple Task Thread Linq Select Where OrderBy OrderByDescending GroupBy First FirstOrDefault Any All Sum Count ToList ToArray ToDictionary Add Remove Clear Length Parse TryParse ToString DateTime TimeSpan Guid Environment Exception ArgumentException InvalidOperationException File Path"),
  java: words("System out println print printf String StringBuilder Math sqrt pow abs max min floor ceil round random Integer Long Double Boolean Character parseInt valueOf toString List ArrayList LinkedList Map HashMap TreeMap Set HashSet TreeSet Queue Deque ArrayDeque PriorityQueue Arrays Collections Optional Stream Collectors Scanner nextInt nextLine hasNext Random Objects equals hashCode length charAt substring indexOf contains split trim toUpperCase toLowerCase isEmpty add get put remove size forEach stream map filter collect sort Thread Runnable Exception RuntimeException IllegalArgumentException"),
  javascript: JS_SYMBOLS,
  typescript: [...JS_SYMBOLS, ...words("Record Partial Required Readonly Pick Omit ReadonlyArray unknown never any")],
};

/**
 * Keywords and common stdlib symbols for a language.
 * @param language - Notebook language.
 * @returns Keyword and symbol lists (never mutated by callers).
 */
export function stdlibFor(language: Language): { keywords: string[]; symbols: string[] } {
  return { keywords: KEYWORDS[language], symbols: STDLIB[language] };
}
