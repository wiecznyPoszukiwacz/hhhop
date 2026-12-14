# R5 — Complete example

A condensed, self-consistent specification exercising most of the language. All
referenced types, errors, and events are declared.

```hhhop
reference lang TypeScript

bus MainBroker
channel orderEvents Envelope over MainBroker
event AddedToCart Item via orderEvents

struct Envelope
	topic string

const MAX_AMOUNT integer = 100

type ItemId string
	minLen 5
	maxLen 10
	startsWith ITM

type ItemAmount integer
	min 1
	max 999

struct Item
	id ItemId
	amount ItemAmount
	wrapAsGift bool = false

param itemId ItemId

error TooMuch
	~ raised when a cart line would exceed the ItemAmount maximum
error WriteError
	~ persistent storage rejected the write
error ConnectionError
	~ storage is unreachable

external CartDb
	op write(items Item[]) -> bool

class ShoppingCart
	state contents Item[]
	readonly version integer
	tool db CartDb supplied

	invariants:
		#NoDuplicates no two items in contents share an id

	init(capacity integer)

	op add(item object) -> bool
		requires:
			#ItemExists item.id exists in catalog
		steps:
			convert item to Item
			call .validateItemId(item.id)
			if contents contains item with id === item.id
				increase amount in cart
				if increased amount > MAX_AMOUNT -> throw TooMuch
			else
				contents push
				emit AddedToCart(item)
			call .tryToStore()
				on WriteError -> log to console
				on error -> TBD
		effects:
			~ alters user's cart contents, writes to db

	fn validateItemId(itemId) -> bool
		guarantees read-only
		example:
			~ validateItemId('non-existent') -> false

	fn tryToStore() -> bool on fail WriteError
		should:
			return result with error on failure
			throw ConnectionError when storage is unreachable
		effects:
			~ writes to db
```
