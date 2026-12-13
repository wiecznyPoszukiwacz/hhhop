# hhhop for programmers

A feature-by-feature tour of hhhop for someone who writes code for a living
and has never seen the language.

> **Status of this document.** This is an introduction, not the definition.
> The single source of truth is [`spec/hhhop-spec-v1.1.md`](spec/hhhop-spec-v1.1.md);
> where this text and the spec disagree, the spec is right. Section numbers
> such as §6.3 point into the spec. The TypeScript, Go and Python fragments
> show *one possible* implementation of each spec fragment — hhhop
> deliberately leaves most mechanics to the implementor (§21). The Python
> fragments are written for Python 3.12 or later and, like the rest of this
> document, indent with tabs.

## What hhhop is

hhhop is a contract specification language for software. You write what the
system promises — types, operations, errors, events, state machines and the
contracts between them — and a human or an AI writes the implementation from
it. You keep exactly as much control over the code as you choose: an
operation can be pinned down step by step, described loosely, or handed to
the implementor with a single word.

Two roles run through the whole language (§1):

- the **author** is always a human, so the syntax is short and forgiving;
- the **reader** is a human or an AI, so the notation borrows what both
  already know: TypeScript type syntax, design-by-contract vocabulary and
  classic OOP keywords.

## Reading a spec in one minute

```hhhop
class ShoppingCart
	~ Holds the items a user intends to buy and enforces the cart limits.
	state contents Item[]

	op add(item Item) -> bool
		requires:
			item.id exists in catalog
		steps:
			if increased amount > MAX_AMOUNT -> throw TooMuch
			contents push
		effects:
			~ alters the user's cart contents
```

- **Indentation is structure.** A declaration owns the more-indented lines
  below it (§3.1).
- **`~` starts prose.** Prose is real contract text, not a comment; the
  tilde may be dropped when the line cannot be mistaken for syntax (§3.3).
- **`//` starts a comment**, which carries no contract content (§3.2).
- **Case tells types from names.** Declared type names are capitalized,
  parameter and property names are lowercase, constants are
  SCREAMING_CASE; borrowed types such as `bool` or `string` keep their
  lowercase spelling (§5).
- **Words ending in a colon are sections** (`requires:`, `steps:`,
  `effects:`); most of them hang under an operation or a component (§12).
- **All `.hhhop` files in a directory tree form one specification.** There
  are no imports, and declaration order does not matter (§2).

The fragments in this document are trimmed to the feature they show. Most
of them leave out `effects:` and `uses:`, which a linter would ask for
(§12.3, §8.2), and they refer to types and errors declared elsewhere.

## Contents

**Types and data**
[1. Constrained types](#1-constrained-types) ·
[2. Union types](#2-union-types) ·
[3. Enumerations](#3-enumerations) ·
[4. Structures](#4-structures) ·
[5. Optional values](#5-optional-values) ·
[6. Constants](#6-constants) ·
[7. Generic types](#7-generic-types)

**Errors**
[8. The error catalog and thrown exceptions](#8-the-error-catalog-and-thrown-exceptions) ·
[9. Returned errors](#9-returned-errors) ·
[10. Handling a callee's errors](#10-handling-a-callees-errors)

**Components**
[11. Classes and other component kinds](#11-classes-and-other-component-kinds) ·
[12. Properties and encapsulation](#12-properties-and-encapsulation) ·
[13. Dependencies and injection](#13-dependencies-and-injection) ·
[14. Lifecycle](#14-lifecycle)

**Operations**
[15. Public and internal operations](#15-public-and-internal-operations) ·
[16. Parameters](#16-parameters) ·
[17. Overloading](#17-overloading) ·
[18. Result ownership](#18-result-ownership) ·
[19. Fluent interfaces](#19-fluent-interfaces) ·
[20. Delegation](#20-delegation)

**Contracts**
[21. Preconditions, guarantees, invariants](#21-preconditions-guarantees-invariants) ·
[22. Purity, idempotency, effects](#22-purity-idempotency-effects) ·
[23. The body: three binding strengths](#23-the-body-three-binding-strengths)

**Concurrency**
[24. Asynchrony](#24-asynchrony) ·
[25. Parallel steps](#25-parallel-steps)

**Relations between components**
[26. Inheritance and overriding](#26-inheritance-and-overriding) ·
[27. Interfaces](#27-interfaces) ·
[28. Design patterns](#28-design-patterns)

**Behavior over time**
[29. State machines](#29-state-machines) ·
[30. Call protocols](#30-call-protocols) ·
[31. Events and listeners](#31-events-and-listeners)

**Boundaries and process**
[32. Remote APIs](#32-remote-apis) ·
[33. Open decisions](#33-open-decisions)

[Also in the language](#also-in-the-language) ·
[What the implementor must always honor](#what-the-implementor-must-always-honor)

---

# Types and data

## 1. Constrained types

Most bugs at a system's edge are values that have the right primitive type
and the wrong content: an id that is too short, an amount of zero. Languages
usually leave this to validation code scattered through the program.

**What hhhop offers.** `type` declares a named type as a base type plus
constraint lines (§5.1). There is a catalog of constraints for strings
(`minLen`, `maxLen`, `startsWith`, `regexp`, `format email`, …), numbers
(`min`, `max`, `positive`, `multipleOf`, …) and arrays (`minItems`,
`unique`, …). A constraint the catalog does not name is written as prose,
which tooling cannot check but the implementor must honor.

```hhhop
type ItemId string
	minLen 5
	maxLen 10
	startsWith ITM

type ItemAmount integer
	min 1
	max 999
```

```ts
type ItemId = string & { readonly __brand: 'ItemId' }
type ItemAmount = number & { readonly __brand: 'ItemAmount' }

function parseItemId(value: string): ItemId {
	if (value.length < 5 || value.length > 10 || !value.startsWith('ITM')) {
		throw new TypeError(`invalid item id: ${value}`)
	}
	return value as ItemId
}

function parseItemAmount(value: number): ItemAmount {
	if (!Number.isInteger(value) || value < 1 || value > 999) {
		throw new TypeError(`invalid item amount: ${value}`)
	}
	return value as ItemAmount
}
```

```go
type ItemID string
type ItemAmount int

func ParseItemID(value string) (ItemID, error) {
	if len(value) < 5 || len(value) > 10 || !strings.HasPrefix(value, "ITM") {
		return "", fmt.Errorf("invalid item id: %q", value)
	}
	return ItemID(value), nil
}

func ParseItemAmount(value int) (ItemAmount, error) {
	if value < 1 || value > 999 {
		return 0, fmt.Errorf("invalid item amount: %d", value)
	}
	return ItemAmount(value), nil
}
```

```py
ItemId = NewType('ItemId', str)
ItemAmount = NewType('ItemAmount', int)

def parse_item_id(value: str) -> ItemId:
	if not 5 <= len(value) <= 10 or not value.startswith('ITM'):
		raise ValueError(f'invalid item id: {value!r}')
	return ItemId(value)

def parse_item_amount(value: int) -> ItemAmount:
	if not 1 <= value <= 999:
		raise ValueError(f'invalid item amount: {value}')
	return ItemAmount(value)
```

## 2. Union types

A union says that a value is one of several types. TypeScript has unions
built in; many other languages need a workaround.

**What hhhop offers.** `|` between types, anywhere a type may stand (§5.2).
It is TypeScript's notation taken verbatim. How a target without unions
renders one is the implementor's decision.

```hhhop
type Identifier integer | string
```

```ts
type Identifier = number | string
```

```go
// Go has no union types; a sealed interface is the usual stand-in.
type Identifier interface{ isIdentifier() }

type IntIdentifier int
type StringIdentifier string

func (IntIdentifier) isIdentifier()    {}
func (StringIdentifier) isIdentifier() {}
```

```py
type Identifier = int | str
```

## 3. Enumerations

An enumeration is a closed set of named values.

**What hhhop offers.** `enum` with a base type of `string` or `integer` and
a list of members (§5.3). In the multi-line form the first word is the
member name and everything after it is the value, so multi-word values need
no quotes; when the value equals the name it can be left out. A single-line
form with `name = 'value'` pairs also exists.

```hhhop
enum OrderStatus string
	pending awaiting payment
	paid
	shipped

enum Permission integer
	read 1
	write 2
	delete 4
```

```ts
const OrderStatus = {
	pending: 'awaiting payment',
	paid: 'paid',
	shipped: 'shipped',
} as const
type OrderStatus = (typeof OrderStatus)[keyof typeof OrderStatus]

const Permission = { read: 1, write: 2, delete: 4 } as const
type Permission = (typeof Permission)[keyof typeof Permission]
```

```go
type OrderStatus string

const (
	OrderStatusPending OrderStatus = "awaiting payment"
	OrderStatusPaid    OrderStatus = "paid"
	OrderStatusShipped OrderStatus = "shipped"
)

type Permission int

const (
	PermissionRead   Permission = 1
	PermissionWrite  Permission = 2
	PermissionDelete Permission = 4
)
```

```py
class OrderStatus(StrEnum):
	PENDING = 'awaiting payment'
	PAID = 'paid'
	SHIPPED = 'shipped'

class Permission(IntEnum):
	READ = 1
	WRITE = 2
	DELETE = 4
```

## 4. Structures

A structure is a record of named, typed fields.

**What hhhop offers.** `struct` with one field per line: name, then type
(§5.4). A `?` after the type makes the field optional, and a default value
does the same. A field may carry its own constraint lines, like a `type`.
Structures may be recursive.

```hhhop
struct Item
	id ItemId
	amount ItemAmount
	note string?
	wrapAsGift bool = false
	discountPercent integer
		min 0
		max 100
```

```ts
interface Item {
	id: ItemId
	amount: ItemAmount
	note?: string
	wrapAsGift: boolean
	discountPercent: number // 0..100, validated on construction
}

function makeItem(input: Omit<Item, 'wrapAsGift'> & { wrapAsGift?: boolean }): Item {
	if (input.discountPercent < 0 || input.discountPercent > 100) {
		throw new TypeError('discountPercent out of range')
	}
	return { wrapAsGift: false, ...input }
}
```

```go
type Item struct {
	ID              ItemID
	Amount          ItemAmount
	Note            *string // nil when absent
	WrapAsGift      bool    // zero value is the default
	DiscountPercent int     // 0..100, validated on construction
}

func NewItem(item Item) (Item, error) {
	if item.DiscountPercent < 0 || item.DiscountPercent > 100 {
		return Item{}, errors.New("discountPercent out of range")
	}
	return item, nil
}
```

```py
@dataclass(kw_only=True)
class Item:
	id: ItemId
	amount: ItemAmount
	note: str | None = None
	wrap_as_gift: bool = False
	discount_percent: int  # 0..100, validated on construction

	def __post_init__(self) -> None:
		if not 0 <= self.discount_percent <= 100:
			raise ValueError('discount_percent out of range')
```

## 5. Optional values

"There may be no value, and that is not an error" is a third outcome next
to a value and a failure. Languages spell it `null`, `undefined`, `Option`,
`Maybe` or a second return value.

**What hhhop offers.** A `?` after any type (§5.8): a return type, a
property, a parameter, a field, a generic argument. The concept is abstract
on purpose: a spec never writes `| null` or `| undefined`; how absence is
rendered is the target language's business. `Item?[]` is an array of
optional items, `Item[]?` an optional array.

```hhhop
class Catalog
	state items Item[]

	op find(id ItemId) -> Item?
		~ the item with this id, if the catalog has one
```

```ts
class Catalog {
	private items: Item[] = []

	public find(id: ItemId): Item | undefined {
		const found = this.items.find((item) => item.id === id)
		return found ? { ...found } : undefined
	}
}
```

```go
type Catalog struct {
	items []Item
}

// Find reports the item with this id; ok is false when there is none.
func (c *Catalog) Find(id ItemID) (item Item, ok bool) {
	for _, candidate := range c.items {
		if candidate.ID == id {
			return candidate, true
		}
	}
	return Item{}, false
}
```

```py
class Catalog:
	def __init__(self) -> None:
		self._items: list[Item] = []

	def find(self, item_id: ItemId) -> Item | None:
		for item in self._items:
			if item.id == item_id:
				return replace(item)  # dataclasses.replace: a copy
		return None
```

## 6. Constants

A constant is a named value known when the spec is written.

**What hhhop offers.** `const NAME Type = value`, with SCREAMING_CASE
names (§5.5). Compound values are written as JSON, inline or as an indented
block. Because the value is fully known, tooling checks it against the
declared type and its constraints.

```hhhop
const MAX_AMOUNT integer = 100

const SUPPORTED_CURRENCIES string[] = ["EUR", "PLN", "USD"]

struct RetryConfig
	retries integer
	timeoutMs integer

const DEFAULT_RETRY RetryConfig
	{
		"retries": 3,
		"timeoutMs": 5000
	}
```

```ts
const MAX_AMOUNT = 100

const SUPPORTED_CURRENCIES: readonly string[] = ['EUR', 'PLN', 'USD']

interface RetryConfig {
	retries: number
	timeoutMs: number
}

const DEFAULT_RETRY: Readonly<RetryConfig> = { retries: 3, timeoutMs: 5000 }
```

```go
const MaxAmount = 100

var SupportedCurrencies = []string{"EUR", "PLN", "USD"}

type RetryConfig struct {
	Retries   int
	TimeoutMs int
}

var DefaultRetry = RetryConfig{Retries: 3, TimeoutMs: 5000}
```

```py
MAX_AMOUNT: Final = 100

SUPPORTED_CURRENCIES: Final[tuple[str, ...]] = ('EUR', 'PLN', 'USD')

@dataclass(frozen=True)
class RetryConfig:
	retries: int
	timeout_ms: int

DEFAULT_RETRY: Final = RetryConfig(retries=3, timeout_ms=5000)
```

## 7. Generic types

Generics let one declaration work for many types.

**What hhhop offers.** A `type` or `struct` declaration and an
`op`/`fn`/`hlpr` header may bind type parameters in `<>` after the name
(§5.10). That is all: there is no constraint syntax (`T extends …` is
reserved) and no inference rules of hhhop's own, and components themselves
are not parametric in v1. Bounds are stated in prose.

```hhhop
struct Page<T>
	items T[]
	total integer

utility Pages
	op map<T, U>(page Page<T>, convertItem fn(T) -> U) -> Page<U>
		~ converts every item and keeps the total
```

```ts
interface Page<T> {
	items: T[]
	total: number
}

function mapPage<T, U>(page: Page<T>, convertItem: (item: T) => U): Page<U> {
	return { items: page.items.map(convertItem), total: page.total }
}
```

```go
type Page[T any] struct {
	Items []T
	Total int
}

func MapPage[T, U any](page Page[T], convertItem func(T) U) Page[U] {
	items := make([]U, 0, len(page.Items))
	for _, item := range page.Items {
		items = append(items, convertItem(item))
	}
	return Page[U]{Items: items, Total: page.Total}
}
```

```py
@dataclass
class Page[T]:
	items: list[T]
	total: int

def map_page[T, U](page: Page[T], convert_item: Callable[[T], U]) -> Page[U]:
	return Page(items=[convert_item(item) for item in page.items], total=page.total)
```

---

# Errors

## 8. The error catalog and thrown exceptions

An exception interrupts the normal flow and travels up the call stack. In
most languages nothing in a function's signature says which exceptions may
escape it.

**What hhhop offers.** Every error is declared once with `error`, with a
prose description or payload fields (§6.1). An operation that may throw says
so in one of two ways (§6.2): `throws: X` leaves the place open, `throw X`
in the body fixes the exact point. An `op` must declare every exception it
lets escape; an internal `fn` propagates its callees' exceptions silently.

```hhhop
error TooMuch
	~ raised when a cart line would exceed the ItemAmount maximum

error ParseError
	line integer
	column integer

class ShoppingCart
	state contents Item[]

	op add(item Item) -> void
		steps:
			if ~ the new amount for this item would exceed MAX_AMOUNT -> throw TooMuch
			contents push
```

```ts
class TooMuch extends Error {}

class ParseError extends Error {
	public constructor(
		public readonly line: number,
		public readonly column: number,
	) {
		super(`parse error at ${line}:${column}`)
	}
}

class ShoppingCart {
	private contents: Item[] = []

	public add(item: Item): void {
		const inCart = this.contents.find((line) => line.id === item.id)?.amount ?? 0
		if (inCart + item.amount > MAX_AMOUNT) {
			throw new TooMuch()
		}
		this.contents.push({ ...item })
	}
}
```

```go
// Go has no exceptions. In this mapping a thrown error becomes a returned
// `error` that callers match with errors.Is / errors.As.
var ErrTooMuch = errors.New("cart line would exceed the maximum amount")

type ParseError struct {
	Line   int
	Column int
}

func (e *ParseError) Error() string {
	return fmt.Sprintf("parse error at %d:%d", e.Line, e.Column)
}

type ShoppingCart struct {
	contents []Item
}

func (c *ShoppingCart) Add(item Item) error {
	inCart := 0
	for _, line := range c.contents {
		if line.ID == item.ID {
			inCart = int(line.Amount)
		}
	}
	if inCart+int(item.Amount) > MaxAmount {
		return ErrTooMuch
	}
	c.contents = append(c.contents, item)
	return nil
}
```

```py
# A Python signature cannot list what it raises; the docstring names it.
class TooMuch(Exception):
	"""Raised when a cart line would exceed the ItemAmount maximum."""

class ParseError(Exception):
	def __init__(self, line: int, column: int) -> None:
		super().__init__(f'parse error at {line}:{column}')
		self.line = line
		self.column = column

class ShoppingCart:
	def __init__(self) -> None:
		self._contents: list[Item] = []

	def add(self, item: Item) -> None:
		"""Raises TooMuch."""
		in_cart = next((line.amount for line in self._contents if line.id == item.id), 0)
		if in_cart + item.amount > MAX_AMOUNT:
			raise TooMuch
		self._contents.append(replace(item))
```

## 9. Returned errors

Some failures are an expected outcome rather than an emergency: a record
that is not there, a write the storage rejected. Returning them as values
makes the caller deal with them.

**What hhhop offers.** `on fail` after the return type lists the errors an
operation may **return** (§6.3). `bool on fail WriteError` is not the union
`bool | WriteError`: it is a result — exactly one of a success carrying the
value or a failure carrying the error. In the body, `fail with X` marks the
point of failure. One operation may combine both mechanisms: domain
failures returned, transport failures thrown.

```hhhop
error WriteError
	~ persistent storage rejected the write
error ConnectionError
	~ storage is unreachable

class CartStore
	tool db CartDb supplied

	op save(items Item[]) -> bool on fail WriteError
		throws: ConnectionError
		steps:
			if ~ db refuses the write -> fail with WriteError
			return true
```

```ts
type Result<T, E> = { ok: true; value: T } | { ok: false; error: E }

class WriteError extends Error {}
class ConnectionError extends Error {}

class CartStore {
	public constructor(private readonly db: CartDb) {}

	/** Throws ConnectionError; returns WriteError as a failed result. */
	public save(items: Item[]): Result<boolean, WriteError> {
		const accepted = this.db.write(items) // may throw ConnectionError
		if (!accepted) {
			return { ok: false, error: new WriteError() }
		}
		return { ok: true, value: true }
	}
}
```

```go
var (
	ErrWrite      = errors.New("storage rejected the write")
	ErrConnection = errors.New("storage is unreachable")
)

type CartStore struct {
	db CartDB
}

// Save returns ErrWrite when the storage refuses the items, and
// ErrConnection when it cannot be reached. Go carries both kinds of
// failure in the same `error` value; the doc comment keeps them apart.
func (s *CartStore) Save(items []Item) (bool, error) {
	accepted, err := s.db.Write(items)
	if err != nil {
		return false, fmt.Errorf("%w: %v", ErrConnection, err)
	}
	if !accepted {
		return false, ErrWrite
	}
	return true, nil
}
```

```py
@dataclass(frozen=True)
class Ok[T]:
	value: T

@dataclass(frozen=True)
class Err[E]:
	error: E

type Result[T, E] = Ok[T] | Err[E]

class WriteError(Exception): ...

# Python already has a builtin ConnectionError; the catalog's error gets a
# name of its own instead of shadowing it.
class StoreConnectionError(Exception): ...

class CartStore:
	def __init__(self, db: CartDb) -> None:
		self._db = db

	def save(self, items: list[Item]) -> Result[bool, WriteError]:
		"""Raises StoreConnectionError; returns WriteError as a failed result."""
		accepted = self._db.write(items)  # may raise StoreConnectionError
		if not accepted:
			return Err(WriteError())
		return Ok(True)
```

## 10. Handling a callee's errors

Calling something that can fail raises the question of what happens to each
failure: is it handled here, translated, or passed on?

**What hhhop offers.** `on` lines under a `call` step describe the handling
per error (§6.4). `on error` is the catch-all. `on * -> fail with *` turns
every remaining exception of the callee into a returned error of the same
name, which keeps long ladders short.

```hhhop
error CheckoutFailed
	~ the cart could not be persisted

class Checkout
	uses: CartStore

	op persist(items Item[]) -> void on fail CheckoutFailed
		steps:
			call CartStore.save(items)
				on WriteError -> fail with CheckoutFailed
				on ConnectionError -> ~ retry once, then fail with CheckoutFailed
```

```ts
class CheckoutFailed extends Error {}

class Checkout {
	public constructor(private readonly store: CartStore) {}

	public persist(items: Item[]): Result<void, CheckoutFailed> {
		for (let attempt = 0; attempt < 2; attempt++) {
			try {
				const saved = this.store.save(items)
				if (!saved.ok) {
					return { ok: false, error: new CheckoutFailed() }
				}
				return { ok: true, value: undefined }
			} catch (error) {
				if (!(error instanceof ConnectionError)) {
					throw error
				}
			}
		}
		return { ok: false, error: new CheckoutFailed() }
	}
}
```

```go
var ErrCheckoutFailed = errors.New("the cart could not be persisted")

type Checkout struct {
	store *CartStore
}

func (c *Checkout) Persist(items []Item) error {
	for attempt := 0; attempt < 2; attempt++ {
		_, err := c.store.Save(items)
		switch {
		case err == nil:
			return nil
		case errors.Is(err, ErrWrite):
			return ErrCheckoutFailed
		case errors.Is(err, ErrConnection):
			continue // retry once
		default:
			return err
		}
	}
	return ErrCheckoutFailed
}
```

```py
class CheckoutFailed(Exception): ...

class Checkout:
	def __init__(self, store: CartStore) -> None:
		self._store = store

	def persist(self, items: list[Item]) -> Result[None, CheckoutFailed]:
		for _attempt in range(2):
			try:
				saved = self._store.save(items)
			except StoreConnectionError:
				continue  # retry once
			if isinstance(saved, Err):
				return Err(CheckoutFailed())
			return Ok(None)
		return Err(CheckoutFailed())
```

---

# Components

## 11. Classes and other component kinds

A system is built from units: classes, services, modules of functions,
third-party packages. They differ less in syntax than in how they are
created and called.

**What hhhop offers.** A component declaration opens with a **kind** and a
name (§8). The kind states how the unit is invoked and where it comes
from:

| Kind | Meaning |
|---|---|
| `class` | a class in the target language |
| `service` | a long-lived, single-responsibility instance used in-process |
| `utility` | a container of pure, stateless functions, with no instance |
| `api` | a remotely callable surface (see [32](#32-remote-apis)) |
| `external` | a module from outside the project; declare only what you use |
| `executable` | a binary to run |
| `component` | a technically unspecified part of the system |
| `app` | the application as a whole, the root of the dependency graph |
| `pattern` | a design shape to follow (see [28](#28-design-patterns)) |

Prose directly under the header is the component's description. The
standard library needs no declaration at all: `call stdlib.foo()` is always
legal.

```hhhop
service PriceService
	~ Computes prices for cart lines. One instance serves the whole process.

	op quote(item Item) -> integer
		~ price of the line in minor currency units

utility Money
	op format(amountMinor integer, currency string) -> string
		~ renders minor units as a decimal amount with the currency code

external CartDb
	~ the vendor's client library for the cart database
	op write(items Item[]) -> bool
```

```ts
import { CartDb } from 'vendor-cart-db' // external: used, not specified

class PriceService {
	public quote(item: Item): number {
		return unitPriceOf(item.id) * item.amount
	}
}

// utility: no instance, plain functions
export function formatMoney(amountMinor: number, currency: string): string {
	return `${(amountMinor / 100).toFixed(2)} ${currency}`
}
```

```go
// external: CartDb comes from the vendor's module; it is used, not specified.

type PriceService struct{}

func (s *PriceService) Quote(item Item) int {
	return unitPriceOf(item.ID) * int(item.Amount)
}

// utility: no instance, a package-level function
func FormatMoney(amountMinor int, currency string) string {
	return fmt.Sprintf("%.2f %s", float64(amountMinor)/100, currency)
}
```

```py
from vendor_cart_db import CartDb  # external: used, not specified

class PriceService:
	def quote(self, item: Item) -> int:
		return unit_price_of(item.id) * item.amount

# utility: no instance, a module-level function
def format_money(amount_minor: int, currency: str) -> str:
	return f'{amount_minor / 100:.2f} {currency}'
```

## 12. Properties and encapsulation

Encapsulation separates what a component shows from what it keeps to
itself.

**What hhhop offers.** Declarators that state the role of each piece of
state (§9): `state` is private, `prop` is public and read-write, `readonly`
is public and read-only. A `prop` or `readonly` may carry `get()` and
`set(value)` accessor sections, described like operations (§9.1). Member
names share one namespace: a property and a method cannot have the same
name, and a parameter cannot be named like a member (§9.2).

```hhhop
class Document
	state lines string[]
	readonly version integer
	prop title string
		set(value)
			~ stores the value trimmed of surrounding whitespace
```

```ts
class Document {
	private lines: string[] = []
	private currentVersion = 0
	private currentTitle = ''

	public get version(): number {
		return this.currentVersion
	}

	public get title(): string {
		return this.currentTitle
	}

	public set title(value: string) {
		this.currentTitle = value.trim()
	}
}
```

```go
type Document struct {
	lines   []string
	version int
	title   string
}

func (d *Document) Version() int { return d.version }

func (d *Document) Title() string { return d.title }

func (d *Document) SetTitle(value string) {
	d.title = strings.TrimSpace(value)
}
```

```py
class Document:
	def __init__(self) -> None:
		self._lines: list[str] = []
		self._version = 0
		self._title = ''

	@property
	def version(self) -> int:
		return self._version

	@property
	def title(self) -> str:
		return self._title

	@title.setter
	def title(self, value: str) -> None:
		self._title = value.strip()
```

## 13. Dependencies and injection

A component rarely works alone. Which other components it needs, who
creates them and who closes them are facts that code usually hides in
constructors and containers.

**What hhhop offers.**

- `uses: D` declares a dependency without fixing where it is used; a
  `call D.method()` in a body declares one at a concrete place. The full
  dependency list is the union, and tooling derives the dependency graph
  from it (§8.2). A component without dependencies says `uses: none`.
- `tool` holds an out-of-domain executor the component uses instrumentally
  (a database session, an HTTP client); `part` holds a domain component
  this one is composed of (§9).
- `supplied` says the environment provides a ready instance; `managed` says
  the component creates and closes it itself. The wiring mechanism is never
  part of the contract.

```hhhop
class OrderService
	uses: Mailer
	tool store OrderStore supplied
	tool cache CacheClient managed
	part pricing PriceCalculator

	op place(order Order) -> void
		steps:
			call PriceCalculator.total(order)
			call OrderStore.save(order)
			call Mailer.sendConfirmation(order)
```

```ts
class OrderService {
	private readonly cache = new CacheClient() // managed: created here, closed in deinit (not shown)
	private readonly pricing = new PriceCalculator() // part of this component

	public constructor(
		private readonly store: OrderStore, // supplied
		private readonly mailer: Mailer,
	) {}

	public place(order: Order): void {
		this.pricing.total(order)
		this.store.save(order)
		this.mailer.sendConfirmation(order)
	}
}
```

```go
type OrderService struct {
	store   OrderStore       // supplied
	mailer  Mailer           // dependency from uses:
	cache   *CacheClient     // managed: created here, closed in deinit (not shown)
	pricing *PriceCalculator // part of this component
}

func NewOrderService(store OrderStore, mailer Mailer) *OrderService {
	return &OrderService{
		store:   store,
		mailer:  mailer,
		cache:   NewCacheClient(),
		pricing: &PriceCalculator{},
	}
}

func (s *OrderService) Place(order Order) {
	s.pricing.Total(order)
	s.store.Save(order)
	s.mailer.SendConfirmation(order)
}
```

```py
class OrderService:
	def __init__(self, store: OrderStore, mailer: Mailer) -> None:
		self._store = store  # supplied
		self._mailer = mailer  # dependency from uses:
		self._cache = CacheClient()  # managed: created here, closed in deinit (not shown)
		self._pricing = PriceCalculator()  # part of this component

	def place(self, order: Order) -> None:
		self._pricing.total(order)
		self._store.save(order)
		self._mailer.send_confirmation(order)
```

## 14. Lifecycle

An instance has to be brought into a usable state and, often, released.
Constructors, factories, destructors and disposers are different mechanics
for the same two moments.

**What hhhop offers.** Two lifecycle members (§10). `init(...)` brings an
instance into a usable state; it declares no return type and may throw.
`deinit()` releases the instance and takes no parameters. Both state
intent only: constructor or factory, destructor or `Close()` is the
implementor's decision. A dependency listed among `init`'s parameters is
thereby supplied.

```hhhop
class Session
	tool db DbConnection managed

	init(url string)
		throws: ConnectionError
		steps:
			~ open db at url

	deinit()
		steps:
			~ close db
```

```ts
class Session implements Disposable {
	private constructor(private readonly db: DbConnection) {}

	/** Throws ConnectionError when the database cannot be reached. */
	public static open(url: string): Session {
		return new Session(DbConnection.open(url))
	}

	public [Symbol.dispose](): void {
		this.db.close()
	}
}

// usage: `using session = Session.open(url)`
```

```go
type Session struct {
	db *DbConnection
}

func NewSession(url string) (*Session, error) {
	db, err := OpenDbConnection(url)
	if err != nil {
		return nil, fmt.Errorf("%w: %v", ErrConnection, err)
	}
	return &Session{db: db}, nil
}

func (s *Session) Close() error {
	return s.db.Close()
}

// usage: `defer session.Close()`
```

```py
class Session:
	def __init__(self, url: str) -> None:
		"""Raises StoreConnectionError when the database cannot be reached."""
		self._db = DbConnection.open(url)

	def close(self) -> None:
		self._db.close()

	def __enter__(self) -> Self:
		return self

	def __exit__(self, *exc_info: object) -> None:
		self.close()

# usage: `with Session(url) as session:`
```

---

# Operations

## 15. Public and internal operations

Not every function of a component is meant for its users.

**What hhhop offers.** Three declarators with the same header shape,
`name(parameters) -> ReturnType`, that differ in intent (§11.1):

- `op` is intended to be called from outside the component;
- `fn` is intended for the component's own use;
- `hlpr` is a small helper outside the main flow. It does not have to be
  named in any body: its existence invites the implementor to use it
  wherever it fits.

This is intent, not access control. The suggested mapping is `op` to
public and `fn`/`hlpr` to private (§21.1). A header without a return type
reads as `-> void`, and `-> never` marks an operation that does not return
normally.

```hhhop
class ShoppingCart
	state contents Item[]

	op add(item Item) -> void
		throws: DuplicateItem
		steps:
			call .ensureNotDuplicate(item.id)
			contents push

	fn ensureNotDuplicate(id ItemId) -> void
		throws: DuplicateItem

	hlpr describe(item Item) -> string
		~ short text for log lines: id and amount
```

```ts
class ShoppingCart {
	private contents: Item[] = []

	public add(item: Item): void {
		this.ensureNotDuplicate(item.id)
		this.contents.push({ ...item })
	}

	private ensureNotDuplicate(id: ItemId): void {
		if (this.contents.some((item) => item.id === id)) {
			throw new DuplicateItem()
		}
	}
}

// hlpr: a module-local function
function describe(item: Item): string {
	return `${item.id} x${item.amount}`
}
```

```go
type ShoppingCart struct {
	contents []Item
}

func (c *ShoppingCart) Add(item Item) error {
	if err := c.ensureNotDuplicate(item.ID); err != nil {
		return err
	}
	c.contents = append(c.contents, item)
	return nil
}

func (c *ShoppingCart) ensureNotDuplicate(id ItemID) error {
	for _, item := range c.contents {
		if item.ID == id {
			return ErrDuplicateItem
		}
	}
	return nil
}

// hlpr: an unexported package-level function
func describe(item Item) string {
	return fmt.Sprintf("%s x%d", item.ID, item.Amount)
}
```

```py
class ShoppingCart:
	def __init__(self) -> None:
		self._contents: list[Item] = []

	def add(self, item: Item) -> None:
		"""Raises DuplicateItem."""
		self._ensure_not_duplicate(item.id)
		self._contents.append(replace(item))

	def _ensure_not_duplicate(self, item_id: ItemId) -> None:
		if any(item.id == item_id for item in self._contents):
			raise DuplicateItem

# hlpr: a module-private function
def _describe(item: Item) -> str:
	return f'{item.id} x{item.amount}'
```

## 16. Parameters

Parameters come with questions a signature often leaves open: is this one
optional, what is its default, will the function modify what I pass?

**What hhhop offers.** (§11.2, §5.6)

- **Three forms:** `name Type`; a bare `name` whose type comes from the
  `param` dictionary; and `name Type = default`, which makes the parameter
  optional.
- **The `param` dictionary** binds a parameter name to a type once, so the
  same name means the same thing throughout its scope: a component, a file
  or the whole corpus.
- **A leading `&`** says the operation mutates the passed object. Without
  it the implementation must not mutate the argument.
- **A `params:` section** adds prose or constraints to individual
  parameters (§12.13).

```hhhop
param itemId ItemId

class Inventory
	op reserve(itemId, amount ItemAmount = 1) -> bool
	op lookup(itemId, includeArchived bool?) -> Item?
	op fill(&buffer Item[], limit integer) -> void
		params:
			limit ~ the most items to append to buffer
				min 1
```

```ts
class Inventory {
	public reserve(itemId: ItemId, amount: ItemAmount = 1 as ItemAmount): boolean {
		return this.tryReserve(itemId, amount)
	}

	public lookup(itemId: ItemId, includeArchived?: boolean): Item | undefined {
		return this.search(itemId, includeArchived ?? false)
	}

	/** Appends to the caller's array, at most `limit` items. */
	public fill(buffer: Item[], limit: number): void {
		buffer.push(...this.available().slice(0, limit))
	}
}
```

```go
// Go has no default or optional parameters; an options struct carries them.
type ReserveOptions struct {
	Amount ItemAmount // zero means the default of 1
}

func (inv *Inventory) Reserve(itemID ItemID, opts ReserveOptions) bool {
	amount := opts.Amount
	if amount == 0 {
		amount = 1
	}
	return inv.tryReserve(itemID, amount)
}

func (inv *Inventory) Lookup(itemID ItemID, includeArchived bool) (Item, bool) {
	return inv.search(itemID, includeArchived)
}

// Fill appends to the caller's slice, at most limit items.
func (inv *Inventory) Fill(buffer *[]Item, limit int) {
	available := inv.available()
	if len(available) > limit {
		available = available[:limit]
	}
	*buffer = append(*buffer, available...)
}
```

```py
# Python passes references, so `&` needs no syntax: `fill` changes the
# caller's list in place. A default value is never a mutable object.
class Inventory:
	def reserve(self, item_id: ItemId, amount: ItemAmount = ItemAmount(1)) -> bool:
		return self._try_reserve(item_id, amount)

	def lookup(self, item_id: ItemId, include_archived: bool | None = None) -> Item | None:
		return self._search(item_id, bool(include_archived))

	def fill(self, buffer: list[Item], limit: int) -> None:
		"""Appends to the caller's list, at most `limit` items."""
		buffer.extend(self._available()[:limit])
```

## 17. Overloading

Overloading gives one name several signatures.

**What hhhop offers.** `op`, `fn` and `hlpr` may be overloaded; the
overloaded headers must stand directly one after another, and each is its
own contract (§11.3). The grouping is what tells an overload from an
accidental duplicate. The classic use is the arity-distinguished getter and
setter of fluent APIs.

```hhhop
class Command
	state commandName string

	op name() -> string
	op name(value string) -> self
```

```ts
class Command {
	private commandName = ''

	public name(): string
	public name(value: string): this
	public name(value?: string): string | this {
		if (value === undefined) {
			return this.commandName
		}
		this.commandName = value
		return this
	}
}
```

```go
// Go has no overloading; the two contracts get two names.
type Command struct {
	commandName string
}

func (c *Command) Name() string { return c.commandName }

func (c *Command) SetName(value string) *Command {
	c.commandName = value
	return c
}
```

```py
# Python has one body per name; typing.overload states the two contracts
# for the type checker and the body tells them apart.
class Command:
	def __init__(self) -> None:
		self._command_name = ''

	@overload
	def name(self) -> str: ...
	@overload
	def name(self, value: str) -> Self: ...
	def name(self, value: str | None = None) -> str | Self:
		if value is None:
			return self._command_name
		self._command_name = value
		return self
```

## 18. Result ownership

When a method returns a collection, the caller needs to know whether it
got its own copy or a window into the object's internals. Most signatures
do not say.

**What hhhop offers.** The default is a **fresh copy the caller owns**. The
word `view` before the return type marks a **live view** of the component's
state: it must not be mutated, and it reflects later changes (§11.4). Both
directions are hard requirements on the implementor (§20).

```hhhop
class ShoppingCart
	state contents Item[]

	op items() -> Item[]
	op liveItems() -> view Item[]
```

```ts
class ShoppingCart {
	private contents: Item[] = []

	public items(): Item[] {
		return this.contents.map((item) => ({ ...item })) // a snapshot
	}

	public liveItems(): ReadonlyArray<Readonly<Item>> {
		return this.contents // live, and read-only at the type level
	}
}
```

```go
func (c *ShoppingCart) Items() []Item {
	return slices.Clone(c.contents) // a snapshot the caller owns
}

// LiveItems iterates over the cart's current contents without copying.
// Go has no read-only slice, so the live view is exposed as an iterator.
func (c *ShoppingCart) LiveItems() iter.Seq[Item] {
	return func(yield func(Item) bool) {
		for _, item := range c.contents {
			if !yield(item) {
				return
			}
		}
	}
}
```

```py
class ShoppingCart:
	def __init__(self) -> None:
		self._contents: list[Item] = []

	def items(self) -> list[Item]:
		return [replace(item) for item in self._contents]  # a snapshot the caller owns

	# Python has no read-only list. Sequence stops a type checker, not the
	# caller, who still holds the live list.
	def live_items(self) -> Sequence[Item]:
		return self._contents
```

## 19. Fluent interfaces

A fluent interface chains calls on the same object:
`builder.option(a).option(b).build()`.

**What hhhop offers.** Lowercase `-> self` as the return type declares that
the operation returns **the very object it was invoked on** (§5.9). It is a
contract statement, not a type: it stands only as the whole return type,
and returning a copy does not conform. Capitalized `Self` is different: it
is the *type* of the component, so `clone() -> Self` promises a fresh
object.

```hhhop
class QueryBuilder
	state conditions string[]

	op where(condition string) -> self
	op clone() -> Self
	op build() -> string
```

```ts
class QueryBuilder {
	private conditions: string[] = []

	public where(condition: string): this {
		this.conditions.push(condition)
		return this
	}

	public clone(): QueryBuilder {
		const copy = new QueryBuilder()
		copy.conditions = [...this.conditions]
		return copy
	}

	public build(): string {
		return this.conditions.join(' AND ')
	}
}
```

```go
type QueryBuilder struct {
	conditions []string
}

func (b *QueryBuilder) Where(condition string) *QueryBuilder {
	b.conditions = append(b.conditions, condition)
	return b // the receiver itself
}

func (b *QueryBuilder) Clone() *QueryBuilder {
	return &QueryBuilder{conditions: slices.Clone(b.conditions)}
}

func (b *QueryBuilder) Build() string {
	return strings.Join(b.conditions, " AND ")
}
```

```py
# typing.Self only says "an instance of this class", so it annotates both
# operations; that `where` returns the receiver itself is kept by its body.
class QueryBuilder:
	def __init__(self) -> None:
		self._conditions: list[str] = []

	def where(self, condition: str) -> Self:
		self._conditions.append(condition)
		return self  # the receiver itself

	def clone(self) -> Self:
		copy = type(self)()
		copy._conditions = list(self._conditions)
		return copy  # a fresh object

	def build(self) -> str:
		return ' AND '.join(self._conditions)
```

## 20. Delegation

A facade often forwards a call unchanged to something it holds. Copying
the target's signature and error list by hand invites drift.

**What hhhop offers.** `op name delegates Target.operation` (§11.5). The
header is bare: parameters, return type, errors, `deferred` and `view` are
those of the target, so they have one source. Under the delegate the author
may add a *delta*: prose and extra `throws:` or `on fail` entries. The
local name may differ from the target's.

```hhhop
error NoIndexForDataset
	~ no engine is registered for the dataset

class SearchManager
	part engine SearchEngine

	op search delegates SearchEngine.search
	op registerDocument delegates SearchEngine.register
		on fail NoIndexForDataset
		~ checks that the dataset has an index before delegating
```

```ts
class SearchManager {
	private readonly engine = new SearchEngine()

	public search(dataset: DatasetId, query: string): SearchHit[] {
		return this.engine.search(dataset, query)
	}

	public registerDocument(dataset: DatasetId, document: Doc): Result<void, NoIndexForDataset> {
		if (!this.engine.hasIndex(dataset)) {
			return { ok: false, error: new NoIndexForDataset() }
		}
		this.engine.register(dataset, document)
		return { ok: true, value: undefined }
	}
}
```

```go
type SearchManager struct {
	engine *SearchEngine
}

func (m *SearchManager) Search(dataset DatasetID, query string) []SearchHit {
	return m.engine.Search(dataset, query)
}

func (m *SearchManager) RegisterDocument(dataset DatasetID, document Doc) error {
	if !m.engine.HasIndex(dataset) {
		return ErrNoIndexForDataset
	}
	m.engine.Register(dataset, document)
	return nil
}
```

```py
class SearchManager:
	def __init__(self) -> None:
		self._engine = SearchEngine()

	def search(self, dataset: DatasetId, query: str) -> list[SearchHit]:
		return self._engine.search(dataset, query)

	def register_document(self, dataset: DatasetId, document: Doc) -> Result[None, NoIndexForDataset]:
		if not self._engine.has_index(dataset):
			return Err(NoIndexForDataset())
		self._engine.register(dataset, document)
		return Ok(None)
```

---

# Contracts

## 21. Preconditions, guarantees, invariants

Design by contract splits responsibility: the caller owes the
preconditions, the implementation owes the postconditions, and some
conditions hold at all times.

**What hhhop offers.** (§12.1, §12.2, §12.8)

- `requires:` lists what the **caller** must satisfy.
- `guarantees:` lists what the **implementation** promises.
- `invariants:` at component level lists conditions that hold between any
  two `op` invocations.

A line may carry a label, `#Name`, and be referenced elsewhere as
`SEE.Name` (§3.5).

```hhhop
class ShoppingCart
	state contents Item[]

	invariants:
		#NoDuplicates no two items in contents share an id

	op remove(id ItemId) -> void
		requires:
			#InCart an item with this id is in contents
		guarantees:
			~ afterwards no item in contents has this id
```

```ts
class ShoppingCart {
	private contents: Item[] = []

	/**
	 * Requires: an item with this id is in the cart (the caller's duty).
	 * Guarantees: afterwards no item in the cart has this id.
	 */
	public remove(id: ItemId): void {
		this.contents = this.contents.filter((item) => item.id !== id)
	}
}
```

```go
// Remove requires that an item with this id is in the cart (the caller's
// duty). Afterwards no item in the cart has this id.
func (c *ShoppingCart) Remove(id ItemID) {
	c.contents = slices.DeleteFunc(c.contents, func(item Item) bool {
		return item.ID == id
	})
}
```

```py
class ShoppingCart:
	def __init__(self) -> None:
		self._contents: list[Item] = []

	def remove(self, item_id: ItemId) -> None:
		"""Removes the item with this id.

		Requires: an item with this id is in the cart (the caller's duty).
		Guarantees: afterwards no item in the cart has this id.
		"""
		self._contents = [item for item in self._contents if item.id != item_id]
```

## 22. Purity, idempotency, effects

Whether a function touches the outside world, and whether calling it twice
is safe, decides how it can be cached, retried and tested.

**What hhhop offers.**

- **Named guarantees** (§12.2): `purity`, `semi-purity` (pure for the
  business; a log line or a metric may still happen) and `idempotency`.
- **`effects:`** describes how the operation changes its environment
  (§12.3).
- The combinations are checked: `effects:` together with
  `guarantees purity` is an error.
- Every member of a `utility` is implicitly pure.

```hhhop
class ShoppingCart
	state contents Item[]

	fn lineTotal(unitPrice integer, amount ItemAmount) -> integer
		guarantees purity

	op clear() -> void
		guarantees idempotency:
			~ clearing an empty cart changes nothing
		effects:
			~ empties the user's cart
```

```ts
class ShoppingCart {
	private contents: Item[] = []

	// pure: depends only on its arguments
	private lineTotal(unitPrice: number, amount: ItemAmount): number {
		return unitPrice * amount
	}

	// idempotent: a second call leaves the same state
	public clear(): void {
		this.contents = []
	}
}
```

```go
// lineTotal is pure: it depends only on its arguments.
func lineTotal(unitPrice int, amount ItemAmount) int {
	return unitPrice * int(amount)
}

// Clear is idempotent: a second call leaves the same state.
func (c *ShoppingCart) Clear() {
	c.contents = nil
}
```

```py
class ShoppingCart:
	def __init__(self) -> None:
		self._contents: list[Item] = []

	# pure: depends only on its arguments
	@staticmethod
	def _line_total(unit_price: int, amount: ItemAmount) -> int:
		return unit_price * amount

	# idempotent: a second call leaves the same state
	def clear(self) -> None:
		self._contents = []
```

## 23. The body: three binding strengths

How much of the implementation should a specification dictate? Too little
and the result surprises you; too much and you have written the code twice.

**What hhhop offers.** Three body sections that differ in binding force
(§12.4), usable together under one operation:

- **`steps:`** — everything listed must appear in the implementation, in
  the order given;
- **`must:`** — everything listed must appear, in any order;
- **`should:`** — a suggestion; the implementor may do it differently.

All three share one small vocabulary of formal phrases (§13). The main
ones are `call`, `use`, `convert x to Type`, `if`/`else`,
`iterate over … as …`, `in parallel`, `throw`, `emit`, `fail with`,
`return`, `on X -> …`, `transition to` and `super(...)`. A line that
matches none of the phrases is prose.

```hhhop
class Checkout
	op run(input object) -> Receipt
		throws: EmptyCart
		steps:
			convert input to Cart
			if ~ input has no items -> throw EmptyCart
			iterate over input.items as item
				call Stock.reserve(item)
			return ~ the receipt for the payment
		must:
			~ every reservation carries the same order number
		should:
			~ reuse a price quote younger than one minute
```

```ts
class Checkout {
	public run(input: unknown): Receipt {
		const cart = parseCart(input) // convert: cast and validate
		if (cart.items.length === 0) {
			throw new EmptyCart()
		}
		const orderNumber = nextOrderNumber() // must: shared by all reservations
		for (const item of cart.items) {
			this.stock.reserve(item, orderNumber)
		}
		return this.pay(cart, orderNumber)
	}
}
```

```go
func (c *Checkout) Run(input map[string]any) (Receipt, error) {
	cart, err := parseCart(input) // convert: cast and validate
	if err != nil {
		return Receipt{}, err
	}
	if len(cart.Items) == 0 {
		return Receipt{}, ErrEmptyCart
	}
	orderNumber := nextOrderNumber() // must: shared by all reservations
	for _, item := range cart.Items {
		c.stock.Reserve(item, orderNumber)
	}
	return c.pay(cart, orderNumber), nil
}
```

```py
class Checkout:
	def run(self, data: object) -> Receipt:
		"""Raises EmptyCart."""
		cart = parse_cart(data)  # convert: cast and validate
		if not cart.items:
			raise EmptyCart
		order_number = next_order_number()  # must: shared by all reservations
		for item in cart.items:
			self._stock.reserve(item, order_number)
		return self._pay(cart, order_number)
```

The `should:` line is not implemented in any of the fragments, and all of
them still conform.

---

# Concurrency

## 24. Asynchrony

An asynchronous operation hands back control before its result exists.
Promises, futures, callbacks and goroutines are different machinery for the
same idea.

**What hhhop offers.** The word `deferred` before the return type: "the
result arrives later" (§14). It names no mechanism. It composes with
`on fail` and `view`. A propagation rule is checked: a function whose body
calls a `deferred` function must itself be `deferred` — except an `api`
operation, which cannot be `deferred` at all.

```hhhop
class DocumentLoader
	uses: Storage

	op load(id DocId) -> deferred Document on fail NotFound
		steps:
			call Storage.read(id)
				on MissingKey -> fail with NotFound
			return ~ the document parsed from the bytes read
```

```ts
class DocumentLoader {
	public constructor(private readonly storage: Storage) {}

	public async load(id: DocId): Promise<Result<Document, NotFound>> {
		try {
			const bytes = await this.storage.read(id)
			return { ok: true, value: parseDocument(bytes) }
		} catch (error) {
			if (error instanceof MissingKey) {
				return { ok: false, error: new NotFound() }
			}
			throw error
		}
	}
}
```

```go
// In Go a deferred operation is usually a blocking call that takes a
// context; the caller decides whether to run it in a goroutine.
func (l *DocumentLoader) Load(ctx context.Context, id DocID) (Document, error) {
	bytes, err := l.storage.Read(ctx, id)
	if errors.Is(err, ErrMissingKey) {
		return Document{}, ErrNotFound
	}
	if err != nil {
		return Document{}, err
	}
	return parseDocument(bytes)
}
```

```py
# deferred is `async def`: the caller awaits the result.
class DocumentLoader:
	def __init__(self, storage: Storage) -> None:
		self._storage = storage

	async def load(self, doc_id: DocId) -> Result[Document, NotFound]:
		try:
			data = await self._storage.read(doc_id)
		except MissingKey:
			return Err(NotFound())
		return Ok(parse_document(data))
```

## 25. Parallel steps

Some steps do not depend on each other and need not wait for each other.

**What hhhop offers.** An `in parallel` block inside a body (§14.1). It
says three things: the branches have no order between them, the next step
starts only when all of them have finished, and no branch uses a value
another branch produces. In `steps:` and `must:` this is an obligation —
the implementation must not make one branch wait for another. The same word
works as a modifier on a loop: `iterate over items as item in parallel`.

```hhhop
class Checkout
	fn prepare(cart Cart) -> deferred void
		steps:
			in parallel
				call PriceService.quote(cart)
				call StockService.reserve(cart)
				call FraudService.score(cart)
			call Payments.charge(cart)
```

```ts
class Checkout {
	private async prepare(cart: Cart): Promise<void> {
		await Promise.all([
			this.prices.quote(cart),
			this.stock.reserve(cart),
			this.fraud.score(cart),
		])
		await this.payments.charge(cart)
	}
}
```

```go
func (c *Checkout) prepare(ctx context.Context, cart Cart) error {
	group, groupCtx := errgroup.WithContext(ctx)
	group.Go(func() error { return c.prices.Quote(groupCtx, cart) })
	group.Go(func() error { return c.stock.Reserve(groupCtx, cart) })
	group.Go(func() error { return c.fraud.Score(groupCtx, cart) })
	if err := group.Wait(); err != nil {
		return err
	}
	return c.payments.Charge(ctx, cart)
}
```

```py
class Checkout:
	async def _prepare(self, cart: Cart) -> None:
		async with asyncio.TaskGroup() as group:
			group.create_task(self._prices.quote(cart))
			group.create_task(self._stock.reserve(cart))
			group.create_task(self._fraud.score(cart))
		await self._payments.charge(cart)
```

---

# Relations between components

hhhop has three main relations, from the tightest bond to the loosest
(§15.1):

| Relation | What it fixes |
|---|---|
| `extends` | the implementation: the child inherits it |
| `implements` | exact names and signatures: the interface, checked |
| `follows` | intent only: what a member is for and a hint at how |

## 26. Inheritance and overriding

A child class reuses its parent's implementation and changes parts of it.

**What hhhop offers.** `extends` (§15.1) and a rule for overrides (§15.2):
the override header **omits** parameters and the return type, because the
signature has one source — the parent — and a copy could drift.
`super(...)` calls the parent's version of the operation being overridden
and passes the parameters through; `super.method()` calls a named parent
method, and is legal only for a method this class overrides.

```hhhop
class LimitedCart extends ShoppingCart
	uses: none

	op add
		throws: TooMuch
		steps:
			call .validateLimitedAmount(item.amount)
			super(...)

	fn validateLimitedAmount(amount ItemAmount) -> void
		throws: TooMuch
```

```ts
class LimitedCart extends ShoppingCart {
	public override add(item: Item): void {
		this.validateLimitedAmount(item.amount)
		super.add(item)
	}

	private validateLimitedAmount(amount: ItemAmount): void {
		if (amount > 10) {
			throw new TooMuch()
		}
	}
}
```

```go
// Go has no inheritance; embedding reuses the parent's implementation.
type LimitedCart struct {
	ShoppingCart
}

func (c *LimitedCart) Add(item Item) error {
	if err := c.validateLimitedAmount(item.Amount); err != nil {
		return err
	}
	return c.ShoppingCart.Add(item)
}

func (c *LimitedCart) validateLimitedAmount(amount ItemAmount) error {
	if amount > 10 {
		return ErrTooMuch
	}
	return nil
}
```

```py
class LimitedCart(ShoppingCart):
	@override
	def add(self, item: Item) -> None:
		"""Raises TooMuch."""
		self._validate_limited_amount(item.amount)
		super().add(item)

	def _validate_limited_amount(self, amount: ItemAmount) -> None:
		if amount > 10:
			raise TooMuch
```

## 27. Interfaces

An interface fixes what a component looks like from outside and says
nothing about the inside.

**What hhhop offers.** `interface` is described like a class but may hold
only `op`, `readonly` and `prop` members plus `invariants:` (§15.3). Its
operations may carry `should:` and `must:` but never `steps:` — ordering
the implementation is already "how". A component binds to it with
`implements` (it declares the conformance) or `satisfies` (it happens to
conform).

```hhhop
interface ItemContainer
	op add(item Item) -> void
		must:
			~ store the item so that contains(item.id) returns true
	op contains(id ItemId) -> bool

class ShoppingCart implements ItemContainer
	state contents Item[]

class Wishlist satisfies ItemContainer
	state entries Item[]

	op add(item Item) -> void
	op contains(id ItemId) -> bool
```

```ts
interface ItemContainer {
	add(item: Item): void
	contains(id: ItemId): boolean
}

class ShoppingCart implements ItemContainer {
	private contents: Item[] = []

	public add(item: Item): void {
		this.contents.push({ ...item })
	}

	public contains(id: ItemId): boolean {
		return this.contents.some((item) => item.id === id)
	}
}

// Wishlist declares nothing; TypeScript's structural typing accepts it
// wherever an ItemContainer is expected.
```

```go
type ItemContainer interface {
	Add(item Item) error
	Contains(id ItemID) bool
}

// implements: the conformance is stated and checked at compile time.
var _ ItemContainer = (*ShoppingCart)(nil)

// satisfies: Go interfaces are satisfied implicitly, so a Wishlist with
// the same two methods is an ItemContainer without saying so.
```

```py
class ItemContainer(Protocol):
	def add(self, item: Item) -> None: ...
	def contains(self, item_id: ItemId) -> bool: ...

# implements: the conformance is stated, and a type checker verifies it.
class ShoppingCart(ItemContainer):
	def __init__(self) -> None:
		self._contents: list[Item] = []

	def add(self, item: Item) -> None:
		self._contents.append(replace(item))

	def contains(self, item_id: ItemId) -> bool:
		return any(item.id == item_id for item in self._contents)

# satisfies: Wishlist declares nothing; a Protocol is structural, so a type
# checker accepts it wherever an ItemContainer is expected.
```

## 28. Design patterns

A team that says "this is a Singleton" or "this is a Repository" tells the
next programmer what to expect and how the thing is built. That knowledge
usually lives in heads and wikis.

**What hhhop offers.** `pattern` names a design shape, or the one way a
project has agreed to realize it; a component adopts it with `follows`
(§8, §15.4). A pattern is documentation for two readers: the author of a
following component learns what to build and how, and its user learns what
to expect.

- Every member of a pattern is a **role**. The follower must declare a
  member that fulfills the role's intent.
- The role's shape is illustrative: name, kind, type and signature may all
  differ in the follower. Nothing is inherited.
- A member claims a role by having the role's name, or by ending its
  declaration with `follows <role>`.
- Shape is never checked; a role that no member claims is a warning in the
  linter's strict mode.

This is the difference from an interface: an interface fixes exact names
and signatures and looks only at the outside, a pattern fixes neither and
also looks inside.

```hhhop
pattern Singleton
	~ exactly one instance exists per process; clients cannot create one
	~ themselves
	state instance Self?
		~ holds the one instance once it exists
	op getInstance() -> Self
		~ gives access to the one instance

class Config follows Singleton
	state current Config? follows instance
	op get() -> view Config follows getInstance
```

```ts
class Config {
	private static current: Config | undefined

	private constructor() {}

	public static get(): Config {
		Config.current ??= new Config()
		return Config.current
	}
}
```

```go
type Config struct{}

var (
	current     *Config
	currentOnce sync.Once
)

func GetConfig() *Config {
	currentOnce.Do(func() { current = &Config{} })
	return current
}
```

```py
class Config:
	_current: ClassVar['Config | None'] = None

	@classmethod
	def get(cls) -> 'Config':
		if cls._current is None:
			cls._current = cls()
		return cls._current

# Python has no private constructors: that clients go through Config.get()
# is a convention the pattern's prose states and nothing enforces.
```

---

# Behavior over time

## 29. State machines

Many components may do different things depending on what happened before:
a session that is logged in, an order that is paid.

**What hhhop offers.** A `states:` section lists transitions in arrow
notation; state names may contain spaces (§16). Two formal phrases tie
operations to the machine: `state is <name>` in `requires:` says when an
operation may be invoked, and `transition to <name>` in a body marks the
point where the state changes. The state graph is the union of all three,
so a transition written in a body need not be repeated in `states:`.

```hhhop
class UserSession
	states:
		anonymous -> logged in
		logged in -> anonymous

	op login(username string, password string) -> bool
		requires:
			state is anonymous
		steps:
			if ~ credentials valid
				transition to logged in
				return true
			return false

	op logout() -> void
		requires:
			state is logged in
		steps:
			transition to anonymous
```

```ts
type SessionState = 'anonymous' | 'logged in'

class UserSession {
	private state: SessionState = 'anonymous'

	/** Requires: the session is anonymous. */
	public login(username: string, password: string): boolean {
		if (credentialsValid(username, password)) {
			this.state = 'logged in'
			return true
		}
		return false
	}

	/** Requires: the session is logged in. */
	public logout(): void {
		this.state = 'anonymous'
	}
}
```

```go
type sessionState int

const (
	stateAnonymous sessionState = iota
	stateLoggedIn
)

type UserSession struct {
	state sessionState
}

// Login requires that the session is anonymous.
func (s *UserSession) Login(username, password string) bool {
	if credentialsValid(username, password) {
		s.state = stateLoggedIn
		return true
	}
	return false
}

// Logout requires that the session is logged in.
func (s *UserSession) Logout() {
	s.state = stateAnonymous
}
```

```py
class SessionState(Enum):
	ANONYMOUS = 'anonymous'
	LOGGED_IN = 'logged in'

class UserSession:
	def __init__(self) -> None:
		self._state = SessionState.ANONYMOUS

	def login(self, username: str, password: str) -> bool:
		"""Requires: the session is anonymous."""
		if credentials_valid(username, password):
			self._state = SessionState.LOGGED_IN
			return True
		return False

	def logout(self) -> None:
		"""Requires: the session is logged in."""
		self._state = SessionState.ANONYMOUS
```

## 30. Call protocols

Some components only work when their operations are called in the right
order: open, then use, then close.

**What hhhop offers.** A `protocol:` section states the order as one
sequence expression over operation names (§12.10), with `*` (zero or more),
`+` (one or more), `?` (optional), parentheses and `|`. Callers must follow
it and the implementor may rely on it. It is meant for linear lifecycles;
branching rules belong in a state machine.

```hhhop
class DbSession
	protocol: connect (query | execute)* close

	op connect(url string) -> void
	op query(sql string) -> Row[]
	op execute(sql string) -> integer
	op close() -> void
```

```ts
const session = new DbSession()
session.connect(url)
try {
	const rows = session.query('SELECT id FROM orders')
	session.execute('DELETE FROM carts WHERE expired')
} finally {
	session.close() // required: the protocol does not mark it optional
}
```

```go
session := &DbSession{}
session.Connect(url)
defer session.Close() // required: the protocol does not mark it optional

rows := session.Query("SELECT id FROM orders")
fmt.Println(len(rows))
session.Execute("DELETE FROM carts WHERE expired")
```

```py
session = DbSession()
session.connect(url)
try:
	rows = session.query('SELECT id FROM orders')
	session.execute('DELETE FROM carts WHERE expired')
finally:
	session.close()  # required: the protocol does not mark it optional
```

## 31. Events and listeners

Event-driven parts of a system talk through a broker instead of calling
each other. Who emits what, on which queue, and who listens is rarely
written down in one place.

**What hhhop offers.** Three declarations from infrastructure to payload
(§7): `bus` names a broker instance, `channel … over <bus>` a queue or
exchange with its envelope type, `event … via <channel>` an event with its
payload type. An operation emits with `emits:` or an `emit E(payload)`
step (§12.7). A component subscribes with `listens:` and handles events
with `when` members, which may carry an `if` filter or `otherwise` (§17).

```hhhop
bus MainBroker
channel orderEvents Envelope over MainBroker
event AddedToCart Item via orderEvents

struct Envelope
	topic string

class ShoppingCart
	state contents Item[]

	op add(item Item) -> void
		steps:
			contents push
			emit AddedToCart(item)

class StockWatcher
	listens: orderEvents

	when AddedToCart(item) if item.amount > 10
		steps:
			~ flag the line for a stock check
	when AddedToCart(item) otherwise
		steps:
			~ decrease the available stock by item.amount
```

```ts
interface Envelope {
	topic: string
}

class ShoppingCart {
	public constructor(private readonly orderEvents: Channel<Envelope>) {}

	public add(item: Item): void {
		this.contents.push({ ...item })
		this.orderEvents.publish('AddedToCart', item)
	}
}

class StockWatcher {
	public constructor(orderEvents: Channel<Envelope>) {
		orderEvents.subscribe('AddedToCart', (item: Item) => {
			if (item.amount > 10) {
				this.flagForStockCheck(item)
			} else {
				this.decreaseStock(item)
			}
		})
	}
}
```

```go
type Envelope struct {
	Topic string
}

func (c *ShoppingCart) Add(item Item) {
	c.contents = append(c.contents, item)
	c.orderEvents.Publish("AddedToCart", item)
}

func NewStockWatcher(orderEvents *Channel) *StockWatcher {
	watcher := &StockWatcher{}
	orderEvents.Subscribe("AddedToCart", func(item Item, _ Envelope) {
		if item.Amount > 10 {
			watcher.flagForStockCheck(item)
		} else {
			watcher.decreaseStock(item)
		}
	})
	return watcher
}
```

```py
@dataclass
class Envelope:
	topic: str

class ShoppingCart:
	def __init__(self, order_events: Channel[Envelope]) -> None:
		self._contents: list[Item] = []
		self._order_events = order_events

	def add(self, item: Item) -> None:
		self._contents.append(replace(item))
		self._order_events.publish('AddedToCart', item)

class StockWatcher:
	def __init__(self, order_events: Channel[Envelope]) -> None:
		order_events.subscribe('AddedToCart', self._on_added_to_cart)

	def _on_added_to_cart(self, item: Item) -> None:
		if item.amount > 10:
			self._flag_for_stock_check(item)
		else:
			self._decrease_stock(item)
```

---

# Boundaries and process

## 32. Remote APIs

A call that crosses a process or network boundary is not an ordinary call:
arguments travel as data, exceptions do not travel at all, and the caller
never holds the object the operation ran on.

**What hhhop offers.** The `api` kind, with hard restrictions on its
operations (§8.1): serializable parameter and return types only; no
`throw`/`throws:` (every exception from a callee must be caught and, where
needed, returned with `on fail`); no `deferred`, no `view`, no `-> self`,
no `&` parameters. A struct in an `api` header describes the serialized
shape; the wire carries untyped data, so the implementation must still
validate what arrives against the declared type.

```hhhop
error InvalidItem
	~ the request body does not describe a valid Item

api CartApi
	uses: ShoppingCart

	op addItem(item Item) -> bool on fail InvalidItem | TooMuch | DuplicateItem
		steps:
			if ~ the received data does not validate against Item -> fail with InvalidItem
			call ShoppingCart.add(item)
				on * -> fail with *
			return true
```

```ts
app.post('/cart/items', (request, response) => {
	let item: Item
	try {
		item = parseItem(request.body) // validate against Item
	} catch {
		response.status(400).json({ ok: false, error: 'InvalidItem' })
		return
	}
	try {
		cart.add(item)
		response.json({ ok: true, value: true })
	} catch (error) {
		if (error instanceof TooMuch || error instanceof DuplicateItem) {
			response.status(409).json({ ok: false, error: error.constructor.name })
			return
		}
		// Not part of the contract: an unexpected fault ends as a transport error.
		response.status(500).end()
	}
})
```

```go
func (api *CartAPI) AddItem(w http.ResponseWriter, r *http.Request) {
	var raw map[string]any
	if err := json.NewDecoder(r.Body).Decode(&raw); err != nil {
		writeFailure(w, http.StatusBadRequest, "InvalidItem")
		return
	}
	item, err := parseItem(raw) // validate against Item
	if err != nil {
		writeFailure(w, http.StatusBadRequest, "InvalidItem")
		return
	}
	switch err := api.cart.Add(item); {
	case errors.Is(err, ErrTooMuch):
		writeFailure(w, http.StatusConflict, "TooMuch")
	case errors.Is(err, ErrDuplicateItem):
		writeFailure(w, http.StatusConflict, "DuplicateItem")
	case err != nil:
		// Not part of the contract: an unexpected fault ends as a transport error.
		w.WriteHeader(http.StatusInternalServerError)
	default:
		writeSuccess(w, true)
	}
}
```

```py
@app.post('/cart/items')
def add_item() -> tuple[dict[str, object], int]:
	try:
		item = parse_item(request.get_json(silent=True))  # validate against Item
	except ValueError:
		return {'ok': False, 'error': 'InvalidItem'}, 400
	try:
		cart.add(item)
	except (TooMuch, DuplicateItem) as error:
		return {'ok': False, 'error': type(error).__name__}, 409
	except Exception:
		# Not part of the contract: an unexpected fault ends as a transport error.
		return {}, 500
	return {'ok': True, 'value': True}, 200
```

## 33. Open decisions

No specification is complete on the first day. The usual result is that
gaps are invisible: nobody can tell a decision that was left open on
purpose from one that was forgotten.

**What hhhop offers.** Placeholders that mark a deliberately open detail
and say **who owns the decision** (§3.6). Tooling never reports them as
errors.

| Placeholder | Meaning |
|---|---|
| `TBD` | no decision yet; the **author** will make it |
| `IMPL` | the **implementor** decides and reports the choice back |
| `IDC` | the implementor decides; no report needed |
| `IDK` | the author cannot decide; to be settled together |
| `PICK` | the implementor picks among options that already exist |
| `REF.name` | the detail is specified in a `ref name` note |
| `NT.name` | attaches a `ref name` note to the element next to it |

Every placeholder except `NT` may stand in place of any element: a type, a
parameter, a step, a whole body. The **additions policy** covers the opposite
direction — whether the implementor may add elements the spec does not
have, per kind: `yes`, `no` or `ask` (§20.1). By default helpers and
private state may be added freely, and operations may not.

```hhhop
type SessionToken IMPL
	~ opaque to clients; at least 128 bits of entropy

class SessionStore
	additions:
		fn ask

	op create(userId string) -> SessionToken
	op expire(token SessionToken) -> TBD
	fn evictExpired() -> void
		steps:
			IDC
```

```ts
// IMPL: chosen by the implementor and reported back to the author.
type SessionToken = string & { readonly __brand: 'SessionToken' }

class SessionStore {
	private readonly sessions = new Map<SessionToken, { userId: string; expiresAt: number }>()

	public create(userId: string): SessionToken {
		const token = randomBytes(32).toString('hex') as SessionToken
		this.sessions.set(token, { userId, expiresAt: Date.now() + SESSION_TTL_MS })
		return token
	}

	// expire(): not implemented — its return type is still TBD, the author's call.

	// IDC: how the expired sessions are found is free, and nobody needs to hear.
	private evictExpired(): void {
		for (const [token, session] of this.sessions) {
			if (session.expiresAt <= Date.now()) {
				this.sessions.delete(token)
			}
		}
	}
}
```

```go
// IMPL: chosen by the implementor and reported back to the author.
type SessionToken string

type session struct {
	userID    string
	expiresAt time.Time
}

type SessionStore struct {
	sessions map[SessionToken]session
}

func (s *SessionStore) Create(userID string) SessionToken {
	raw := make([]byte, 32)
	rand.Read(raw) // crypto/rand: never returns an error since Go 1.24
	token := SessionToken(hex.EncodeToString(raw))
	s.sessions[token] = session{userID: userID, expiresAt: time.Now().Add(sessionTTL)}
	return token
}

// Expire: not implemented — its return type is still TBD, the author's call.

// IDC: how the expired sessions are found is free, and nobody needs to hear.
func (s *SessionStore) evictExpired() {
	now := time.Now()
	maps.DeleteFunc(s.sessions, func(_ SessionToken, entry session) bool {
		return !entry.expiresAt.After(now)
	})
}
```

```py
# IMPL: chosen by the implementor and reported back to the author.
SessionToken = NewType('SessionToken', str)

@dataclass
class _Session:
	user_id: str
	expires_at: float

class SessionStore:
	def __init__(self) -> None:
		self._sessions: dict[SessionToken, _Session] = {}

	def create(self, user_id: str) -> SessionToken:
		token = SessionToken(secrets.token_hex(32))
		self._sessions[token] = _Session(user_id, time.time() + SESSION_TTL_SECONDS)
		return token

	# expire(): not implemented — its return type is still TBD, the author's call.

	# IDC: how the expired sessions are found is free, and nobody needs to hear.
	def _evict_expired(self) -> None:
		now = time.time()
		for token in [token for token, session in self._sessions.items() if session.expires_at <= now]:
			del self._sessions[token]
```

---

# Also in the language

Constructs without a direct counterpart in code, in one line each:

| Construct | What it is for | Spec |
|---|---|---|
| `~ prose` | free text that is part of the contract | §3.3 |
| ` ```fence``` ` | a fragment in the reference language, or any tagged language | §3.4 |
| `#Label` / `SEE.Label` | name a line and refer to it elsewhere | §3.5 |
| `ref name` | a note holding long prose or code that a `REF.`/`NT.` marker points to | §5.7 |
| `term word` | a domain term defined once, for the corpus or for one component | §5.11 |
| `reference lang` | selects the type vocabulary; TypeScript by default | §4 |
| common types | `bool`, `integer`, `float`, `string`, `void`, `T[]` and function types `fn(T) -> U` are always available | §4 |
| `Dict<K, V>` | a map whose keys compare structurally | §4 |
| `emits one of:` | events that exclude each other in one run of an operation | §12.7 |
| `delivery: best-effort` | on a channel: an emission never fails the emitter, and a listener may miss events | §7 |
| `example:` | worked examples; named `scenario` blocks at component level | §12.5 |
| `logs:` | business logging requirements | §12.11 |
| `visibility:` | `public` or `internal` (the default) place in the product's surface | §12.12 |
| `stage:` | `planned` (specified, not yet built) or `experimental` | §12.14 |
| `deprecated:` | marks an item as deprecated and names the replacement | §12.6 |
| `continued` | splits one large component across several files | §8 |
| `app` | the application as a whole; home of signal and process-lifecycle handlers | §8 |

Deliberately **not** in the language, with the reasons in §23: `static`,
`abstract`, and a default member declarator.

# What the implementor must always honor

Most of hhhop leaves mechanics to the implementor. A short list does not
(§20):

- a parameter without `&` is never mutated; one with `&` is operated on
  directly, never on a copy;
- an operation without `view` returns a fresh copy the caller owns; one
  with `view` returns a reference to live state;
- an operation declared `-> self` returns the receiver itself;
- an `op` declares every exception it lets escape and every error it can
  return;
- branches of an `in parallel` block do not wait for each other.

# Where to go next

- [`spec/hhhop-spec-v1.1.md`](spec/hhhop-spec-v1.1.md) — the language
  specification. Appendix A is a complete example that exercises most of
  the language; §22 describes the author/implementor workflow, including
  writing a spec for code that already exists.
- `tooling/` — a tree-sitter grammar, a parser, a language server and a
  corpus viewer. The tooling is derived from the spec and may lag behind
  it.
