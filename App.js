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

// Initialize SQL.js
async function initSQL() {
  try {
    sqlLib = await initSqlJs({
      locateFile: (file) =>
        `https://cdnjs.cloudflare.com/ajax/libs/sql.js/1.8.0/${file}`,
    });
    createSampleDatabase();
    showStatus("Sample database loaded successfully", "success");
  } catch (error) {
    showStatus("Error initializing SQL.js: " + error.message, "error");
  }
}

// Create sample database
function createSampleDatabase() {
  db = new sqlLib.Database();

  // Create Employee table
  db.run(`
                CREATE TABLE Employee (
                    id INTEGER PRIMARY KEY,
                    name TEXT NOT NULL,
                    age INTEGER,
                    department TEXT,
                    salary REAL
                )
            `);

  // Insert sample data
  const employees = [
    [1, "Alice", 25, "Engineering", 75000],
    [2, "Bob", 35, "Marketing", 65000],
    [3, "Charlie", 28, "Engineering", 80000],
    [4, "Diana", 32, "HR", 70000],
    [5, "Eve", 40, "Marketing", 85000],
  ];

  employees.forEach((emp) => {
    db.run("INSERT INTO Employee VALUES (?, ?, ?, ?, ?)", emp);
  });

  // Create Department table
  db.run(`
                CREATE TABLE Department (
                    name TEXT PRIMARY KEY,
                    budget REAL,
                    location TEXT
                )
            `);

  const departments = [
    ["Engineering", 500000, "Building A"],
    ["Marketing", 300000, "Building B"],
    ["HR", 200000, "Building C"],
  ];

  departments.forEach((dept) => {
    db.run("INSERT INTO Department VALUES (?, ?, ?)", dept);
  });

  // Create Student table
  db.run(`
                CREATE TABLE Student (
                    student_id INTEGER PRIMARY KEY,
                    name TEXT,
                    major TEXT,
                    gpa REAL,
                    year INTEGER
                )
            `);

  const students = [
    [1, "John", "Computer Science", 3.8, 3],
    [2, "Mary", "Mathematics", 3.9, 2],
    [3, "David", "Physics", 3.5, 4],
    [4, "Sarah", "Computer Science", 3.7, 1],
    [5, "Mike", "Mathematics", 3.2, 2],
  ];

  students.forEach((student) => {
    db.run("INSERT INTO Student VALUES (?, ?, ?, ?, ?)", student);
  });
}

// Manual RA Tokenizer
class ManualTokenizer {
  constructor() {
    this.operatorSymbols = {
      σ: SELECTION,
      π: PROJECTION,
      "∪": UNION,
      "−": DIFFERENCE,
      "×": CARTESIAN,
      "∩": INTERSECTION,
    };
  }

  tokenize(expression) {
    const tokens = [];
    let i = 0;

    while (i < expression.length) {
      const char = expression[i];

      // Skip whitespace
      if (/\s/.test(char)) {
        i++;
        continue;
      }

      // RA operator symbols
      if (this.operatorSymbols[char]) {
        tokens.push(char);
        i++;
      }
      // Parentheses and comma
      else if ("(),".includes(char)) {
        tokens.push(char);
        i++;
      }
      // Numbers
      else if (/\d/.test(char)) {
        let num = "";
        while (i < expression.length && /[\d.]/.test(expression[i])) {
          num += expression[i];
          i++;
        }
        tokens.push(num);
      }
      // Identifiers
      else if (/[a-zA-Z_]/.test(char)) {
        let identifier = "";
        while (i < expression.length && /[a-zA-Z0-9_]/.test(expression[i])) {
          identifier += expression[i];
          i++;
        }
        tokens.push(identifier);
      }
      // Comparison operators
      else if (">=<!".includes(char)) {
        let op = char;
        if (i + 1 < expression.length && expression[i + 1] === "=") {
          op += "=";
          i++;
        }
        tokens.push(op);
        i++;
      }
      // String literals
      else if ("\"'".includes(char)) {
        const quote = char;
        let stringLiteral = quote;
        i++;
        while (i < expression.length && expression[i] !== quote) {
          stringLiteral += expression[i];
          i++;
        }
        if (i < expression.length) {
          stringLiteral += expression[i]; // closing quote
          i++;
        }
        tokens.push(stringLiteral);
      }
      // Other characters
      else {
        tokens.push(char);
        i++;
      }
    }

    return tokens;
  }
}

// Manual RA Parser
class ManualParser {
  constructor() {
    this.tokenizer = new ManualTokenizer();
    this.tokens = [];
    this.position = 0;
  }

  parse(expression) {
    this.tokens = this.tokenizer.tokenize(expression);
    this.position = 0;
    return this.parseExpression();
  }

  currentToken() {
    if (this.position < this.tokens.length) {
      return this.tokens[this.position];
    }
    return null;
  }

  consumeToken() {
    const token = this.currentToken();
    if (token) {
      this.position++;
    }
    return token;
  }

  parseExpression() {
    const token = this.currentToken();

    if (!token) {
      throw new Error("Empty expression");
    }

    // Check operators
    if (token === "σ") {
      return this.parseSelection();
    } else if (token === "π") {
      return this.parseProjection();
    } else if (token === "∪") {
      return this.parseBinaryOperation(UNION);
    } else if (token === "−") {
      return this.parseBinaryOperation(DIFFERENCE);
    } else if (token === "×") {
      return this.parseBinaryOperation(CARTESIAN);
    } else if (token === "∩") {
      return this.parseBinaryOperation(INTERSECTION);
    } else if (token === "(") {
      // Parenthesized expression
      this.consumeToken(); // consume '('
      const node = this.parseExpression();
      if (this.currentToken() === ")") {
        this.consumeToken(); // consume ')'
      }
      return node;
    } else {
      // Relation name
      const relation = this.consumeToken();
      return { relation: relation };
    }
  }

  parseSelection() {
    this.consumeToken(); // consume 'σ'

    // Parse condition until '('
    const conditionParts = [];
    while (this.currentToken() && this.currentToken() !== "(") {
      conditionParts.push(this.consumeToken());
    }

    const condition = conditionParts.join(" ");

    // Parse relation
    if (this.currentToken() === "(") {
      this.consumeToken(); // consume '('
      const child = this.parseExpression();
      if (this.currentToken() === ")") {
        this.consumeToken(); // consume ')'
      }

      return {
        operator: SELECTION,
        condition: condition,
        leftChild: child,
      };
    } else {
      throw new Error("Expected '(' after selection condition");
    }
  }

  parseProjection() {
    this.consumeToken(); // consume 'π'

    // Parse attributes until '('
    const attributes = [];
    while (this.currentToken() && this.currentToken() !== "(") {
      const token = this.consumeToken();
      if (token !== ",") {
        attributes.push(token);
      }
    }

    // Parse relation
    if (this.currentToken() === "(") {
      this.consumeToken(); // consume '('
      const child = this.parseExpression();
      if (this.currentToken() === ")") {
        this.consumeToken(); // consume ')'
      }

      return {
        operator: PROJECTION,
        attributes: attributes,
        leftChild: child,
      };
    } else {
      throw new Error("Expected '(' after projection attributes");
    }
  }

  parseBinaryOperation(operatorType) {
    this.consumeToken(); // consume operator

    if (this.currentToken() === "(") {
      this.consumeToken(); // consume '('

      const left = this.parseExpression();

      if (this.currentToken() === ",") {
        this.consumeToken(); // consume ','
      }

      const right = this.parseExpression();

      if (this.currentToken() === ")") {
        this.consumeToken(); // consume ')'
      }

      return {
        operator: operatorType,
        leftChild: left,
        rightChild: right,
      };
    } else {
      throw new Error("Expected '(' after binary operator");
    }
  }
}

// Manual RA to SQL Converter
class ManualRAToSQLConverter {
  constructor() {
    this.parser = new ManualParser();
  }

  convert(raExpression) {
    const ast = this.parser.parse(raExpression);
    return this.convertNode(ast);
  }

  convertNode(node) {
    // Base case: just a relation name
    if (!node.operator) {
      return node.relation;
    }

    // Selection
    if (node.operator === SELECTION) {
      let childSQL = this.convertNode(node.leftChild);
      if (node.leftChild.operator) {
        childSQL = "(" + childSQL + ")";
      }
      return "SELECT * FROM " + childSQL + " WHERE " + node.condition;
    }

    // Projection
    else if (node.operator === PROJECTION) {
      let childSQL = this.convertNode(node.leftChild);
      const attrList = node.attributes.join(", ");

      if (node.leftChild.operator) {
        childSQL = "(" + childSQL + ")";
      }

      return "SELECT " + attrList + " FROM " + childSQL;
    }

    // Binary operations
    else if (node.operator === UNION) {
      const leftSQL = this.convertNode(node.leftChild);
      const rightSQL = this.convertNode(node.rightChild);
      return "(" + leftSQL + ") UNION (" + rightSQL + ")";
    } else if (node.operator === DIFFERENCE) {
      const leftSQL = this.convertNode(node.leftChild);
      const rightSQL = this.convertNode(node.rightChild);
      return "(" + leftSQL + ") EXCEPT (" + rightSQL + ")";
    } else if (node.operator === CARTESIAN) {
      let leftSQL = this.convertNode(node.leftChild);
      let rightSQL = this.convertNode(node.rightChild);

      // Add parentheses only if the child is a complex subquery
      if (node.leftChild.operator) {
        leftSQL = "(" + leftSQL + ")";
      }
      if (node.rightChild.operator) {
        rightSQL = "(" + rightSQL + ")";
      }

      return "SELECT * FROM " + leftSQL + " CROSS JOIN " + rightSQL;
    } else if (node.operator === INTERSECTION) {
      const leftSQL = this.convertNode(node.leftChild);
      const rightSQL = this.convertNode(node.rightChild);
      return "(" + leftSQL + ") INTERSECT (" + rightSQL + ")";
    } else {
      throw new Error("Unsupported operator: " + node.operator);
    }
  }
}

// Initialize converter
const converter = new ManualRAToSQLConverter();

// File upload handler
document.getElementById("dbFile").addEventListener("change", function (event) {
  const file = event.target.files[0];
  if (file) {
    loadDatabaseFile(file);
  }
});

// Load database file
async function loadDatabaseFile(file) {
  try {
    const arrayBuffer = await file.arrayBuffer();
    const uint8Array = new Uint8Array(arrayBuffer);
    db = new sqlLib.Database(uint8Array);

    showStatus(`Database "${file.name}" loaded successfully`, "success");
    updateSchema();
  } catch (error) {
    showStatus("Error loading database: " + error.message, "error");
    createSampleDatabase(); // Fallback to sample
  }
}

// Convert RA expression to SQL
function convertExpression() {
  const raInput = document.getElementById("raInput").value.trim();

  if (!raInput) {
    showStatus("Please enter a relational algebra expression", "error");
    return;
  }

  try {
    const sql = converter.convert(raInput);
    document.getElementById("sqlOutput").textContent = sql;
    showStatus("Expression converted successfully", "success");
  } catch (error) {
    document.getElementById("sqlOutput").textContent =
      "-- Error: " + error.message;
    showStatus("Conversion error: " + error.message, "error");
  }
}

// Execute SQL query
function executeQuery() {
  if (!db) {
    showStatus("No database loaded", "error");
    return;
  }

  const sqlOutput = document.getElementById("sqlOutput").textContent.trim();

  if (!sqlOutput || sqlOutput.startsWith("--")) {
    showStatus("Please convert an RA expression first", "error");
    return;
  }

  try {
    const results = db.exec(sqlOutput);
    displayQueryResults(results);
    showStatus("Query executed successfully", "success");
  } catch (error) {
    showStatus("Execution error: " + error.message, "error");
    document.getElementById(
      "queryResults"
    ).innerHTML = `<div class="error">Execution Error: ${error.message}</div>`;
  }
}

// Display query results
function displayQueryResults(results) {
  const container = document.getElementById("queryResults");

  if (!results || results.length === 0) {
    container.innerHTML =
      '<div style="padding: 2rem; text-align: center; color: #666;">No results found</div>';
    return;
  }

  const result = results[0];
  const columns = result.columns;
  const values = result.values;

  let html = '<div class="table-container"><table>';

  // Header
  html += "<thead><tr>";
  columns.forEach((col) => {
    html += `<th>${col}</th>`;
  });
  html += "</tr></thead>";

  // Rows
  html += "<tbody>";
  values.forEach((row) => {
    html += "<tr>";
    row.forEach((cell) => {
      html += `<td>${cell || ""}</td>`;
    });
    html += "</tr>";
  });
  html += "</tbody></table></div>";

  container.innerHTML = html;
}

// Update database schema display
function updateSchema() {
  if (!db) return;

  try {
    const tables = db.exec("SELECT name FROM sqlite_master WHERE type='table'");
    const schemaDisplay = document.getElementById("schemaDisplay");
    let html = "";

    if (tables && tables[0]) {
      const tableNames = tables[0].values.map((row) => row[0]);

      tableNames.forEach((tableName) => {
        const tableInfo = db.exec(`PRAGMA table_info(${tableName})`);

        html += `<div class="table-schema">`;
        html += `<div class="table-name">${tableName}</div>`;

        if (tableInfo && tableInfo[0]) {
          tableInfo[0].values.forEach((col) => {
            const [cid, name, type, notnull, dfltValue, pk] = col;
            const pkClass = pk ? " pk" : "";
            const pkText = pk ? " (PK)" : "";
            html += `<div class="column${pkClass}">${name} (${type})${pkText}</div>`;
          });
        }

        html += `</div>`;
      });
    }

    schemaDisplay.innerHTML = html || "<div>No tables found</div>";
  } catch (error) {
    document.getElementById(
      "schemaDisplay"
    ).innerHTML = `<div class="error">Error loading schema: ${error.message}</div>`;
  }
}

// Show/hide schema
function showSchema() {
  const schemaSection = document.getElementById("schemaSection");
  if (schemaSection.style.display === "none") {
    schemaSection.style.display = "block";
    updateSchema();
  } else {
    schemaSection.style.display = "none";
  }
}

// Set example expression
function setExample(example) {
  document.getElementById("raInput").value = example;
  convertExpression();
}

// Clear all inputs and outputs
function clearAll() {
  document.getElementById("raInput").value = "";
  document.getElementById("sqlOutput").textContent =
    "-- Your generated SQL will appear here";
  document.getElementById("queryResults").innerHTML =
    '<div style="padding: 2rem; text-align: center; color: #666;">No query executed yet</div>';
  document.getElementById("schemaSection").style.display = "none";
}

// Show status messages
function showStatus(message, type) {
  const dbStatus = document.getElementById("dbStatus");
  const className = type === "success" ? "success" : "error";
  dbStatus.innerHTML = `<div class="${className}">${message}</div>`;

  // Clear status after 5 seconds
  setTimeout(() => {
    dbStatus.innerHTML = "";
  }, 5000);
}

// Keyboard shortcuts
document.addEventListener("keydown", function (event) {
  // Ctrl+Enter to convert
  if (event.ctrlKey && event.key === "Enter") {
    event.preventDefault();
    convertExpression();
  }

  // Ctrl+Shift+Enter to execute
  if (event.ctrlKey && event.shiftKey && event.key === "Enter") {
    event.preventDefault();
    executeQuery();
  }
});

// Auto-resize textarea
document.getElementById("raInput").addEventListener("input", function () {
  this.style.height = "auto";
  this.style.height = Math.max(150, this.scrollHeight) + "px";
});

// Initialize application
window.addEventListener("load", function () {
  initSQL();

  // Add helpful tooltips
  document.getElementById("raInput").addEventListener("focus", function () {
    showStatus(
      "Tip: Use Ctrl+Enter to convert, Ctrl+Shift+Enter to execute",
      "success"
    );
  });
});

// Add sample data preview on load
function showSampleDataPreview() {
  setTimeout(() => {
    if (db) {
      try {
        const results = db.exec(
          "SELECT name, age, department FROM Employee LIMIT 3"
        );
        if (results && results[0]) {
          console.log("Sample data loaded:", results[0].values);
        }
      } catch (error) {
        console.log("Error loading sample preview:", error);
      }
    }
  }, 1000);
}

// Enhanced error handling with suggestions
function showEnhancedError(error, raExpression) {
  let suggestion = "";

  if (error.message.includes("Empty expression")) {
    suggestion = "Try: π name,age (Employee)";
  } else if (error.message.includes("Expected")) {
    suggestion = "Check parentheses and operator syntax";
  } else if (error.message.includes("no such table")) {
    suggestion = "Available tables: Employee, Department, Student";
  }

  const errorMsg =
    error.message + (suggestion ? "\nSuggestion: " + suggestion : "");
  showStatus(errorMsg, "error");
}

// Add drag and drop for database files
function setupDragDrop() {
  const fileUpload = document.querySelector(".file-upload");

  fileUpload.addEventListener("dragover", function (e) {
    e.preventDefault();
    this.style.borderColor = "#00f2fe";
    this.style.background =
      "linear-gradient(135deg, rgba(79, 172, 254, 0.15) 0%, rgba(0, 242, 254, 0.15) 100%)";
  });

  fileUpload.addEventListener("dragleave", function (e) {
    e.preventDefault();
    this.style.borderColor = "#4facfe";
    this.style.background =
      "linear-gradient(135deg, rgba(79, 172, 254, 0.05) 0%, rgba(0, 242, 254, 0.05) 100%)";
  });

  fileUpload.addEventListener("drop", function (e) {
    e.preventDefault();
    this.style.borderColor = "#4facfe";
    this.style.background =
      "linear-gradient(135deg, rgba(79, 172, 254, 0.05) 0%, rgba(0, 242, 254, 0.05) 100%)";

    const files = e.dataTransfer.files;
    if (files.length > 0) {
      loadDatabaseFile(files[0]);
    }
  });
}

// Initialize drag and drop
window.addEventListener("load", function () {
  setupDragDrop();
  showSampleDataPreview();
});
