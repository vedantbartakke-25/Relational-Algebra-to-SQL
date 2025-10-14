// Global variables
let db = null;
let sqlLib = null;

// Constants for operators
const SELECTION = "SELECTION";
const PROJECTION = "PROJECTION";
const UNION = "UNION";
const DIFFERENCE = "DIFFERENCE";
const CARTESIAN = "CARTESIAN";
const INTERSECTION = "INTERSECTION";
const NATURAL_JOIN = "NATURAL_JOIN";
const RENAME = "RENAME";
const DIVISION = "DIVISION";

// Initialize SQL.js
async function initSQL() {
  try {
    sqlLib = await initSqlJs({
      locateFile: (file) =>
        `https://cdnjs.cloudflare.com/ajax/libs/sql.js/1.10.3/${file}`,
    });
    // Load university.db by default
    const response = await fetch("./university.db");
    const arrayBuffer = await response.arrayBuffer();
    db = new sqlLib.Database(new Uint8Array(arrayBuffer));
    showStatus("Sample 'university.db' loaded successfully", "success");
    updateSchema();
  } catch (error) {
    console.error("Initialization error:", error);
    showStatus("Error loading sample database. Using fallback.", "error");
    createSampleDatabase(); // Fallback
  }
}

// Fallback database creator
function createSampleDatabase() {
  db = new sqlLib.Database();
  db.run(`CREATE TABLE Employee (id INTEGER, name TEXT, salary REAL)`);
  updateSchema();
}

class Tokenizer {
  constructor() {
    this.operatorSymbols = {
      σ: SELECTION,
      π: PROJECTION,
      "∪": UNION,
      "−": DIFFERENCE,
      "×": CARTESIAN,
      "∩": INTERSECTION,
      "⋈": NATURAL_JOIN,
      ρ: RENAME,
      "÷": DIVISION,
    };
  }
  tokenize(expression) {
    const tokens = [];
    let i = 0;
    const regex =
      /(\s+)|(σ|π|∪|−|×|∩|⋈|ρ|÷)|(\(|\)|,)|([a-zA-Z_][a-zA-Z0-9_]*)|('[^']*')|([0-9]+\.?[0-9]*)|(>=|<=|<>|!=|=|<|>)/;
    while (i < expression.length) {
      const match = expression.substring(i).match(regex);
      if (match) {
        if (!match[1]) {
          // Ignore whitespace
          tokens.push(match[0]);
        }
        i += match[0].length;
      } else {
        i++; // Move past unrecognized characters
      }
    }
    return tokens;
  }
}

class Parser {
  constructor() {
    this.tokenizer = new Tokenizer();
    this.tokens = [];
    this.position = 0;
    this.binaryOperators = {
      "∪": { type: UNION, precedence: 1 },
      "−": { type: DIFFERENCE, precedence: 1 },
      "∩": { type: INTERSECTION, precedence: 1 },
      "×": { type: CARTESIAN, precedence: 2 },
      "⋈": { type: NATURAL_JOIN, precedence: 2 },
      "÷": { type: DIVISION, precedence: 3 },
    };
  }

  parse(expression) {
    this.tokens = this.tokenizer.tokenize(expression);
    this.position = 0;
    if (this.tokens.length === 0) throw new Error("No valid tokens found");
    const result = this.parseExpression(0);
    if (this.position < this.tokens.length) {
      throw new Error(`Unexpected token '${this.currentToken()}'`);
    }
    return result;
  }

  currentToken() {
    return this.tokens[this.position];
  }
  consumeToken() {
    return this.tokens[this.position++];
  }
  peekToken() {
    return this.tokens[this.position + 1];
  }

  parseExpression(minPrecedence) {
    let leftNode = this.parsePrimaryExpression();
    while (true) {
      const token = this.currentToken();
      if (!token) break;
      const opInfo = this.binaryOperators[token];
      if (!opInfo || opInfo.precedence < minPrecedence) break;
      this.consumeToken();
      const rightNode = this.parseExpression(opInfo.precedence + 1);
      leftNode = {
        operator: opInfo.type,
        leftChild: leftNode,
        rightChild: rightNode,
      };
    }
    return leftNode;
  }

  parsePrimaryExpression() {
    const token = this.currentToken();
    if (!token) throw new Error("Unexpected end of expression");

    if (token === "σ") return this.parseSelection();
    if (token === "π") return this.parseProjection();
    if (token === "ρ") return this.parseRename();
    if (this.binaryOperators[token] && this.peekToken() === "(") {
      return this.parseFunctionalBinaryOperation();
    }
    if (token === "(") {
      this.consumeToken();
      const node = this.parseExpression(0);
      if (this.consumeToken() !== ")") throw new Error("Expected ')'");
      return node;
    }
    return { relation: this.consumeToken() };
  }

  parseFunctionalBinaryOperation() {
    const opInfo = this.binaryOperators[this.consumeToken()];
    if (this.consumeToken() !== "(") throw new Error("Expected '('");
    const leftChild = this.parseExpression(0);
    if (this.consumeToken() !== ",") throw new Error("Expected ','");
    const rightChild = this.parseExpression(0);
    if (this.consumeToken() !== ")") throw new Error("Expected ')'");
    return { operator: opInfo.type, leftChild, rightChild };
  }

  parseSelection() {
    this.consumeToken(); // 'σ'
    const conditionTokens = [];
    while (this.currentToken() && this.currentToken() !== "(") {
      conditionTokens.push(this.consumeToken());
    }
    if (!this.currentToken())
      throw new Error("Selection is missing its relation expression.");
    const condition = conditionTokens.join(" ");
    return {
      operator: SELECTION,
      condition,
      leftChild: this.parsePrimaryExpression(),
    };
  }

  parseProjection() {
    this.consumeToken(); // 'π'
    const attributes = [];
    if (!this.currentToken() || this.currentToken() === "(")
      throw new Error("Projection requires attributes.");

    attributes.push(this.consumeToken()); // First attribute
    while (this.currentToken() === ",") {
      this.consumeToken(); // ','
      attributes.push(this.consumeToken()); // Next attribute
    }

    if (!this.currentToken())
      throw new Error("Projection is missing its relation expression.");
    return {
      operator: PROJECTION,
      attributes,
      leftChild: this.parsePrimaryExpression(),
    };
  }

  parseRename() {
    this.consumeToken(); // 'ρ'
    const newName = this.consumeToken();
    if (!newName || this.binaryOperators[newName] || "()".includes(newName))
      throw new Error("Invalid new name for rename operator.");
    return {
      operator: RENAME,
      newName,
      leftChild: this.parsePrimaryExpression(),
    };
  }
}

class RAToSQLConverter {
  constructor(database) {
    this.parser = new Parser();
    this.aliasCounter = 0;
    this.db = database;
  }

  convert(raExpression) {
    this.aliasCounter = 0;
    const ast = this.parser.parse(raExpression);
    return this.convertNode(ast);
  }

  getNextAlias() {
    return `t${++this.aliasCounter}`;
  }

  getRelationAttributes(node) {
    if (node.attributes) return node.attributes;
    if (node.relation) {
      try {
        const res = this.db.exec(`PRAGMA table_info(${node.relation})`);
        if (!res.length) throw new Error();
        return res[0].values.map((row) => row[1]);
      } catch (e) {
        throw new Error(`Could not find schema for table '${node.relation}'`);
      }
    }
    const tempSql = this.convertNode(node);
    try {
      const stmt = this.db.prepare(`SELECT * FROM (${tempSql}) LIMIT 0`);
      const columns = stmt.getColumnNames();
      stmt.free();
      return columns;
    } catch (e) {
      throw new Error("Could not determine attributes for a sub-expression.");
    }
  }

  convertNode(node) {
    if (node.relation) return node.relation;
    switch (node.operator) {
      case SELECTION:
        return this.convertSelection(node);
      case PROJECTION:
        return this.convertProjection(node);
      case RENAME:
        return `(${this.convertNode(node.leftChild)}) AS ${node.newName}`;
      case UNION:
        return this.convertSetOperation(node, "UNION");
      case DIFFERENCE:
        return this.convertSetOperation(node, "EXCEPT");
      case INTERSECTION:
        return this.convertSetOperation(node, "INTERSECT");
      case CARTESIAN:
        return this.convertCartesian(node);
      case NATURAL_JOIN:
        return this.convertNaturalJoin(node);
      case DIVISION:
        return this.convertDivision(node);
      default:
        throw new Error(`Unsupported operator: ${node.operator}`);
    }
  }

  convertSelection(node) {
    let childSQL = this.convertNode(node.leftChild);
    if (node.leftChild.operator) {
      childSQL = `(${childSQL}) AS ${this.getNextAlias()}`;
    }
    return `SELECT * FROM ${childSQL} WHERE ${node.condition}`;
  }

  convertProjection(node) {
    const attrList = node.attributes.join(", ");
    let childSQL = this.convertNode(node.leftChild);

    if (node.leftChild.operator === SELECTION) {
      const selectionSQL = this.convertSelection(node.leftChild);
      return selectionSQL.replace("SELECT *", `SELECT DISTINCT ${attrList}`);
    }

    if (node.leftChild.operator) {
      childSQL = `(${childSQL}) AS ${this.getNextAlias()}`;
    }
    return `SELECT DISTINCT ${attrList} FROM ${childSQL}`;
  }

  convertSetOperation(node, sqlOperator) {
    let leftSQL = this.convertNode(node.leftChild);
    if (!node.leftChild.operator) leftSQL = `SELECT * FROM ${leftSQL}`;
    let rightSQL = this.convertNode(node.rightChild);
    if (!node.rightChild.operator) rightSQL = `SELECT * FROM ${rightSQL}`;
    return `(${leftSQL}) ${sqlOperator} (${rightSQL})`;
  }

  convertCartesian(node) {
    let leftSQL = this.convertNode(node.leftChild);
    if (node.leftChild.operator)
      leftSQL = `(${leftSQL}) AS ${this.getNextAlias()}`;
    let rightSQL = this.convertNode(node.rightChild);
    if (node.rightChild.operator)
      rightSQL = `(${rightSQL}) AS ${this.getNextAlias()}`;
    return `SELECT * FROM ${leftSQL} CROSS JOIN ${rightSQL}`;
  }

  convertNaturalJoin(node) {
    let leftSQL = this.convertNode(node.leftChild);
    if (node.leftChild.operator)
      leftSQL = `(${leftSQL}) AS ${this.getNextAlias()}`;
    let rightSQL = this.convertNode(node.rightChild);
    if (node.rightChild.operator)
      rightSQL = `(${rightSQL}) AS ${this.getNextAlias()}`;
    return `SELECT * FROM ${leftSQL} NATURAL JOIN ${rightSQL}`;
  }

  convertDivision(node) {
    const dividendAttrs = this.getRelationAttributes(node.leftChild);
    const divisorAttrs = this.getRelationAttributes(node.rightChild);
    const resultAttrs = dividendAttrs.filter(
      (attr) => !divisorAttrs.includes(attr)
    );
    const commonAttrs = dividendAttrs.filter((attr) =>
      divisorAttrs.includes(attr)
    );

    if (resultAttrs.length === 0 || commonAttrs.length === 0) {
      throw new Error(
        "Invalid relations for Division. No unique or common attributes found."
      );
    }

    const dividendSQL = `(${this.convertNode(node.leftChild)})`;
    const divisorSQL = `(${this.convertNode(node.rightChild)})`;
    const t1 = this.getNextAlias(),
      t2 = this.getNextAlias(),
      t3 = this.getNextAlias();

    const resultAttrList = resultAttrs.map((a) => `${t1}.${a}`).join(", ");
    const join1 = resultAttrs
      .map((a) => `${t1}.${a} = ${t3}.${a}`)
      .join(" AND ");
    const join2 = commonAttrs
      .map((a) => `${t2}.${a} = ${t3}.${a}`)
      .join(" AND ");

    return `SELECT DISTINCT ${resultAttrList} FROM ${dividendSQL} AS ${t1} WHERE NOT EXISTS (SELECT * FROM ${divisorSQL} AS ${t2} WHERE NOT EXISTS (SELECT * FROM ${dividendSQL} AS ${t3} WHERE (${join1}) AND (${join2})))`;
  }
}

let converter;

function convertExpression() {
  const raInput = document.getElementById("raInput").value.trim();
  if (!raInput)
    return showStatus("Please enter a relational algebra expression", "error");

  try {
    converter = new RAToSQLConverter(db);
    const sql = converter.convert(raInput);
    document.getElementById("sqlOutput").textContent = sql;
    showStatus("Expression converted successfully", "success");
  } catch (error) {
    console.error("Conversion error:", error);
    document.getElementById(
      "sqlOutput"
    ).textContent = `-- Error: ${error.message}`;
    showError(error);
  }
}

document.getElementById("dbFile").addEventListener("change", function (event) {
  const file = event.target.files[0];
  if (file) loadDatabaseFile(file);
});

async function loadDatabaseFile(file) {
  try {
    const arrayBuffer = await file.arrayBuffer();
    db = new sqlLib.Database(new Uint8Array(arrayBuffer));
    showStatus(`Database "${file.name}" loaded successfully`, "success");
    updateSchema();
  } catch (error) {
    showStatus("Error loading database: " + error.message, "error");
    createSampleDatabase();
  }
}

function updateSchema() {
  if (!db) return;
  const schemaDisplay = document.getElementById("schemaDisplay");
  try {
    const tables = db.exec(
      "SELECT name FROM sqlite_master WHERE type='table' AND name NOT LIKE 'sqlite_%'"
    );
    let html = "";
    if (tables.length > 0) {
      tables[0].values.forEach((row) => {
        const tableName = row[0];
        const tableInfo = db.exec(`PRAGMA table_info(${tableName})`);
        html += `<div class="table-schema"><div class="table-name">${tableName}</div>`;
        tableInfo[0].values.forEach((col) => {
          html += `<div class="column">${col[1]} <span class="type">(${col[2]})</span></div>`;
        });
        html += `</div>`;
      });
    }
    schemaDisplay.innerHTML = html || "No tables found.";
  } catch (error) {
    schemaDisplay.innerHTML = `<div class="error">Error loading schema: ${error.message}</div>`;
  }
}

function setExample(example) {
  document.getElementById("raInput").value = example;
  convertExpression();
}

function clearAll() {
  document.getElementById("raInput").value = "";
  document.getElementById("sqlOutput").textContent =
    "-- Your generated SQL will appear here";
}

function showStatus(message, type) {
  const dbStatus = document.getElementById("dbStatus");
  dbStatus.className = `status-message ${type}`;
  dbStatus.textContent = message;
  setTimeout(() => {
    dbStatus.textContent = "";
    dbStatus.className = "status-message";
  }, 5000);
}

function showError(error) {
  let suggestion = "";
  if (error.message.includes("Expected"))
    suggestion = "Check your parentheses and operator syntax.";
  else if (error.message.includes("schema for table"))
    suggestion = "Make sure table names are correct. View the schema for help.";
  else if (error.message.includes("attributes"))
    suggestion = "Check that projection (π) is followed by column names.";

  const errorMsg =
    error.message + (suggestion ? `\n\nSuggestion: ${suggestion}` : "");
  showStatus(errorMsg, "error");
}

function setupDragDrop() {
  const fileUpload = document.querySelector(".file-upload");
  fileUpload.addEventListener("dragover", (e) => {
    e.preventDefault();
    e.currentTarget.classList.add("dragover");
  });
  fileUpload.addEventListener("dragleave", (e) => {
    e.preventDefault();
    e.currentTarget.classList.remove("dragover");
  });
  fileUpload.addEventListener("drop", (e) => {
    e.preventDefault();
    e.currentTarget.classList.remove("dragover");
    if (e.dataTransfer.files.length > 0)
      loadDatabaseFile(e.dataTransfer.files[0]);
  });
}

// NEW FUNCTION to handle operator clicks
function insertOperator(op) {
  const textarea = document.getElementById("raInput");
  const start = textarea.selectionStart;
  const end = textarea.selectionEnd;
  const text = textarea.value;
  const before = text.substring(0, start);
  const after = text.substring(end, text.length);
  textarea.value = before + op + after;
  textarea.focus();
  textarea.selectionStart = textarea.selectionEnd = start + op.length;
}

document.addEventListener("keydown", (event) => {
  if (event.ctrlKey && event.key === "Enter") {
    event.preventDefault();
    convertExpression();
  }
});

document.getElementById("raInput").addEventListener("input", function () {
  this.style.height = "auto";
  this.style.height = Math.max(250, this.scrollHeight) + "px";
});

window.addEventListener("load", () => {
  initSQL();
  setupDragDrop();
});
