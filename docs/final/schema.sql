CREATE INDEX ix_item_category_id ON item (category_id);

CREATE INDEX ix_item_name ON item (name);

CREATE INDEX ix_item_supplier_id ON item (supplier_id);

CREATE INDEX ix_movement_item_id ON movement (item_id);

CREATE TABLE auditevent (
	id INTEGER NOT NULL, 
	kind VARCHAR NOT NULL, 
	entity_id INTEGER, 
	created_at DATETIME NOT NULL, 
	PRIMARY KEY (id)
);

CREATE TABLE category (
	id INTEGER NOT NULL, 
	name VARCHAR(80) NOT NULL, 
	PRIMARY KEY (id), 
	UNIQUE (name)
);

CREATE TABLE importsource (
	id INTEGER NOT NULL, 
	fingerprint VARCHAR(64) NOT NULL, 
	imported_at DATETIME NOT NULL, 
	PRIMARY KEY (id), 
	UNIQUE (fingerprint)
);

CREATE TABLE item (
	id INTEGER NOT NULL, 
	sku VARCHAR(32) NOT NULL, 
	name VARCHAR NOT NULL, 
	price FLOAT NOT NULL, 
	quantity INTEGER NOT NULL, 
	min_stock INTEGER NOT NULL, 
	category_id INTEGER NOT NULL, 
	supplier_id INTEGER NOT NULL, 
	size VARCHAR NOT NULL, 
	color VARCHAR NOT NULL, 
	location VARCHAR NOT NULL, 
	description VARCHAR NOT NULL, 
	active BOOLEAN NOT NULL, 
	PRIMARY KEY (id), 
	CHECK (price > 0 AND price <= 10000000), 
	CHECK (quantity >= 0 AND quantity <= 100000), 
	CHECK (min_stock >= 0 AND min_stock <= 100000), 
	UNIQUE (sku), 
	FOREIGN KEY(category_id) REFERENCES category (id), 
	FOREIGN KEY(supplier_id) REFERENCES supplier (id)
);

CREATE TABLE movement (
	id INTEGER NOT NULL, 
	item_id INTEGER NOT NULL, 
	kind VARCHAR NOT NULL, 
	quantity INTEGER NOT NULL, 
	note VARCHAR NOT NULL, 
	created_at DATETIME NOT NULL, 
	PRIMARY KEY (id), 
	CHECK (quantity > 0 AND quantity <= 100000), 
	CHECK (kind IN ('receipt','issue')), 
	FOREIGN KEY(item_id) REFERENCES item (id)
);

CREATE TABLE supplier (
	id INTEGER NOT NULL, 
	name VARCHAR NOT NULL, 
	email VARCHAR(200) NOT NULL, 
	phone VARCHAR NOT NULL, 
	city VARCHAR NOT NULL, 
	PRIMARY KEY (id), 
	UNIQUE (email)
);