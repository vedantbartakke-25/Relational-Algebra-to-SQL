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
const THETA_JOIN = "THETA_JOIN";
const RENAME = "RENAME";

// Initialize SQL.js with better error handling
async function initSQL() {
  try {
    // Using a more stable version of SQL.js
    sqlLib = await initSqlJs({
      locateFile: (file) =>
        `https://cdnjs.cloudflare.com/ajax/libs/sql.js/1.10.3/${file}`,
    });
    createSampleDatabase();
    showStatus("Sample database loaded successfully", "success");
  } catch (error) {
    console.error("SQL.js initialization error:", error);
    showStatus("Error initializing SQL.js: " + error.message, "error");
  }
}

// Create comprehensive sample database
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

  // Insert sample employees
  const employees = [
    [1, "Alice", 25, "Engineering", 75000],
    [2, "Bob", 35, "Marketing", 65000],
    [3, "Charlie", 28, "Engineering", 80000],
    [4, "Diana", 32, "HR", 70000],
    [5, "Eve", 40, "Marketing", 85000],
    [6, "Frank", 45, "Engineering", 95000],
    [7, "Grace", 29, "HR", 72000],
  ];

  employees.forEach((emp) => {
    db.run("INSERT INTO Employee VALUES (?, ?, ?, ?, ?)", emp);
  });

  // Create Department table
  db.run(`
    CREATE TABLE Department (
      name TEXT PRIMARY KEY,
      budget REAL,
      location TEXT,
      manager_id INTEGER
    )
  `);

  const departments = [
    ["Engineering", 500000, "Building A", 1],
    ["Marketing", 300000, "Building B", 2],
    ["HR", 200000, "Building C", 4],
  ];

  departments.forEach((dept) => {
    db.run("INSERT INTO Department VALUES (?, ?, ?, ?)", dept);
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

  // Create Project table for join examples
  db.run(`
    CREATE TABLE Project (
      project_id INTEGER PRIMARY KEY,
      project_name TEXT,
      department TEXT,
      budget REAL
    )
  `);

  const projects = [
    [1, "Web Portal", "Engineering", 100000],
    [2, "Mobile App", "Engineering", 150000],
    [3, "Marketing Campaign", "Marketing", 50000],
    [4, "HR System", "HR", 75000],
  ];

  projects.forEach((project) => {
    db.run("INSERT INTO Project VALUES (?, ?, ?, ?)", project);
  });
}

// Enhanced Tokenizer with better symbol handling
class EnhancedTokenizer {
  constructor() {
    this.operatorSymbols = {
      σ: SELECTION,
      π: PROJECTION,
      "∪": UNION,
      "−": DIFFERENCE,
      "×": CARTESIAN,
      "∩": INTERSECTION,
      "⋈": NATURAL_JOIN,
      "⋈θ": THETA_JOIN,
      ρ: RENAME,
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

      // Check for theta join symbol (⋈θ)
      if (char === "⋈" && i + 1 < expression.length && expression[i + 1] === "θ") {
        tokens.push("⋈θ");
        i += 2;
        continue;
      }

      // RA operator symbols
      if (this.operatorSymbols[char]) {
        tokens.push(char);
        i++;
      }
      // Parentheses, comma, and other delimiters
      else if ("(),".includes(char)) {
        tokens.push(char);
        i++;
      }
      // Numbers (including decimals)
      else if (/\d/.test(char)) {
        let num = "";
        while (i < expression.length && /[\d.]/.test(expression[i])) {
          num += expression[i];
          i++;
        }
        tokens.push(num);
      }
      // Identifiers and keywords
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
        if (i + 1 < expression.length && "=".includes(expression[i + 1])) {
          op += expression[i + 1];
          i++;
        }
        tokens.push(op);
        i++;
      }
      // String literals with proper quote handling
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
      // Logical operators
      else if (char === "&" || char === "|") {
        if (i + 1 < expression.length && expression[i + 1] === char) {
          tokens.push(char + char); // && or ||
          i += 2;
        } else {
          tokens.push(char);
          i++;
        }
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

// Enhanced Parser with better error handling and support for more operations
class EnhancedParser {
  constructor() {
    this.tokenizer = new EnhancedTokenizer();
    this.tokens = [];
    this.position = 0;

    this.binaryOperators = {
      "∪": UNION,
      "−": DIFFERENCE,
      "×": CARTESIAN,
      "∩": INTERSECTION,
      "⋈": NATURAL_JOIN,
      "⋈θ": THETA_JOIN,
    };
  }

  parse(expression) {
    if (!expression || expression.trim() === "") {
      throw new Error("Empty expression provided");
    }
    
    this.tokens = this.tokenizer.tokenize(expression);
    this.position = 0;
    
    if (this.tokens.length === 0) {
      throw new Error("No valid tokens found in expression");
    }
    
    const result = this.parseExpression();
    
    // Check if there are unused tokens
    if (this.position < this.tokens.length) {
      throw new Error(`Unexpected token '${this.currentToken()}' at position ${this.position}`);
    }
    
    return result;
  }

  currentToken() {
    return this.position < this.tokens.length ? this.tokens[this.position] : null;
  }

  consumeToken() {
    if (this.position < this.tokens.length) {
      this.position++;
    }
    return this.tokens[this.position - 1];
  }

  peekToken(offset = 1) {
    const pos = this.position + offset;
    return pos < this.tokens.length ? this.tokens[pos] : null;
  }

  parseExpression() {
    let leftNode = this.parsePrimaryExpression();

    // Handle infix binary operators
    while (this.currentToken() && this.binaryOperators[this.currentToken()]) {
      const operatorToken = this.consumeToken();
      const operatorType = this.binaryOperators[operatorToken];
      const rightNode = this.parsePrimaryExpression();

      leftNode = {
        operator: operatorType,
        leftChild: leftNode,
        rightChild: rightNode,
        operatorSymbol: operatorToken
      };
    }

    return leftNode;
  }

  parsePrimaryExpression() {
    const token = this.currentToken();

    if (!token) {
      throw new Error("Unexpected end of expression");
    }

    if (token === "σ") {
      return this.parseSelection();
    } else if (token === "π") {
      return this.parseProjection();
    } else if (token === "ρ") {
      return this.parseRename();
    } else if (token === "(") {
      this.consumeToken(); // Consume '('
      const node = this.parseExpression();
      if (this.currentToken() !== ")") {
        throw new Error("Expected ')' to close parenthesized expression");
      }
      this.consumeToken(); // Consume ')'
      return node;
    } else if (this.binaryOperators[token]) {
      return this.parseBinaryOperation();
    } else {
      // Must be a relation name
      const relation = this.consumeToken();
      if (this.binaryOperators[relation] || ["σ", "π", "ρ", "(", ")"].includes(relation)) {
        throw new Error(`Unexpected token '${relation}', expected a relation name`);
      }
      return { relation: relation };
    }
  }

  parseBinaryOperation() {
    const operatorToken = this.consumeToken();
    const operatorType = this.binaryOperators[operatorToken];
    
    if (this.currentToken() !== "(") {
      throw new Error(`Expected '(' after binary operator ${operatorToken}`);
    }
    this.consumeToken(); // consume '('
    
    const leftChild = this.parseExpression();
    
    if (this.currentToken() !== ",") {
      throw new Error(`Expected ',' in binary operation ${operatorToken}`);
    }
    this.consumeToken(); // consume ','
    
    const rightChild = this.parseExpression();
    
    if (this.currentToken() !== ")") {
      throw new Error(`Expected ')' to close binary operation ${operatorToken}`);
    }
    this.consumeToken(); // consume ')'
    
    return {
      operator: operatorType,
      leftChild: leftChild,
      rightChild: rightChild,
      operatorSymbol: operatorToken
    };
  }

  parseSelection() {
    this.consumeToken(); // Consume 'σ'
    
    // Parse condition until we hit opening parenthesis
    const conditionTokens = [];
    while (this.currentToken() && this.currentToken() !== "(") {
      conditionTokens.push(this.consumeToken());
    }
    
    if (conditionTokens.length === 0) {
      throw new Error("Selection operator requires a condition");
    }
    
    const condition = conditionTokens.join(" ").trim();
    const child = this.parsePrimaryExpression();

    return {
      operator: SELECTION,
      condition: condition,
      leftChild: child,
    };
  }

  parseProjection() {
    this.consumeToken(); // Consume 'π'
    
    const attributes = [];
    while (this.currentToken() && this.currentToken() !== "(") {
      const token = this.consumeToken();
      if (token !== ",") {
        attributes.push(token);
      }
    }
    
    if (attributes.length === 0) {
      throw new Error("Projection operator requires at least one attribute");
    }

    const child = this.parsePrimaryExpression();

    return {
      operator: PROJECTION,
      attributes: attributes,
      leftChild: child,
    };
  }

  parseRename() {
    this.consumeToken(); // Consume 'ρ'
    
    // Parse new name and optional attribute mappings
    const renameTokens = [];
    while (this.currentToken() && this.currentToken() !== "(") {
      const token = this.consumeToken();
      if (token !== ",") {
        renameTokens.push(token);
      }
    }
    
    if (renameTokens.length === 0) {
      throw new Error("Rename operator requires new relation name");
    }

    const child = this.parsePrimaryExpression();

    return {
      operator: RENAME,
      newName: renameTokens[0],
      attributes: renameTokens.slice(1),
      leftChild: child,
    };
  }
}

// Enhanced RA to SQL Converter with better SQL generation
class EnhancedRAToSQLConverter {
  constructor() {
    this.parser = new EnhancedParser();
    this.aliasCounter = 0;
  }

  convert(raExpression) {
    try {
      this.aliasCounter = 0;
      const ast = this.parser.parse(raExpression);
      const sql = this.convertNode(ast);
      
      // Clean up and format the SQL
      return this.formatSQL(sql);
    } catch (error) {
      throw new Error(`Conversion failed: ${error.message}`);
    }
  }

  getNextAlias() {
    return `t${++this.aliasCounter}`;
  }

  formatSQL(sql) {
    return sql
      .replace(/\s+/g, ' ')
      .replace(/\(\s+/g, '(')
      .replace(/\s+\)/g, ')')
      .trim();
  }

  convertNode(node) {
    if (!node) {
      throw new Error("Invalid node in AST");
    }

    // Base case: relation name
    if (!node.operator) {
      if (!node.relation) {
        throw new Error("Invalid relation node");
      }
      return node.relation;
    }

    switch (node.operator) {
      case SELECTION:
        return this.convertSelection(node);
      case PROJECTION:
        return this.convertProjection(node);
      case UNION:
        return this.convertUnion(node);
      case DIFFERENCE:
        return this.convertDifference(node);
      case INTERSECTION:
        return this.convertIntersection(node);
      case CARTESIAN:
        return this.convertCartesian(node);
      case NATURAL_JOIN:
        return this.convertNaturalJoin(node);
      case THETA_JOIN:
        return this.convertThetaJoin(node);
      case RENAME:
        return this.convertRename(node);
      default:
        throw new Error(`Unsupported operator: ${node.operator}`);
    }
  }

  convertSelection(node) {
    let childSQL = this.convertNode(node.leftChild);
    
    if (node.leftChild.operator) {
      const alias = this.getNextAlias();
      childSQL = `(${childSQL}) AS ${alias}`;
    }
    
    // Clean up condition (remove quotes if they're around the whole condition)
    let condition = node.condition;
    if (condition.startsWith('"') && condition.endsWith('"')) {
      condition = condition.slice(1, -1);
    }
    if (condition.startsWith("'") && condition.endsWith("'")) {
      condition = condition.slice(1, -1);
    }
    
    return `SELECT * FROM ${childSQL} WHERE ${condition}`;
  }

  convertProjection(node) {
    let childSQL = this.convertNode(node.leftChild);
    const attrList = node.attributes.join(", ");

    if (node.leftChild.operator) {
      const alias = this.getNextAlias();
      childSQL = `(${childSQL}) AS ${alias}`;
    }

    return `SELECT ${attrList} FROM ${childSQL}`;
  }

  convertUnion(node) {
    return this.convertSetOperation(node, "UNION");
  }

  convertDifference(node) {
    return this.convertSetOperation(node, "EXCEPT");
  }

  convertIntersection(node) {
    return this.convertSetOperation(node, "INTERSECT");
  }

  convertSetOperation(node, sqlOperator) {
    let leftSQL = this.convertNode(node.leftChild);
    let rightSQL = this.convertNode(node.rightChild);

    // Ensure both sides are SELECT statements
    if (!node.leftChild.operator) {
      leftSQL = `SELECT * FROM ${leftSQL}`;
    }
    if (!node.rightChild.operator) {
      rightSQL = `SELECT * FROM ${rightSQL}`;
    }

    return `(${leftSQL}) ${sqlOperator} (${rightSQL})`;
  }

  convertCartesian(node) {
    let leftSQL = this.convertNode(node.leftChild);
    let rightSQL = this.convertNode(node.rightChild);

    if (node.leftChild.operator) {
      const alias = this.getNextAlias();
      leftSQL = `(${leftSQL}) AS ${alias}`;
    }
    if (node.rightChild.operator) {
      const alias = this.getNextAlias();
      rightSQL = `(${rightSQL}) AS ${alias}`;
    }

    return `SELECT * FROM ${leftSQL} CROSS JOIN ${rightSQL}`;
  }

  convertNaturalJoin(node) {
    let leftSQL = this.convertNode(node.leftChild);
    let rightSQL = this.convertNode(node.rightChild);

    if (node.leftChild.operator) {
      const alias = this.getNextAlias();
      leftSQL = `(${leftSQL}) AS ${alias}`;
    }
    if (node.rightChild.operator) {
      const alias = this.getNextAlias();
      rightSQL = `(${rightSQL}) AS ${alias}`;
    }

    return `SELECT * FROM ${leftSQL} NATURAL JOIN ${rightSQL}`;
  }

  convertThetaJoin(node) {
    // For theta join, we need to extract the condition from the context
    // This is a simplified implementation
    let leftSQL = this.convertNode(node.leftChild);
    let rightSQL = this.convertNode(node.rightChild);

    if (node.leftChild.operator) {
      const alias = this.getNextAlias();
      leftSQL = `(${leftSQL}) AS ${alias}`;
    }
    if (node.rightChild.operator) {
      const alias = this.getNextAlias();
      rightSQL = `(${rightSQL}) AS ${alias}`;
    }

    return `SELECT * FROM ${leftSQL} INNER JOIN ${rightSQL} ON 1=1`;
  }

  convertRename(node) {
    let childSQL = this.convertNode(node.leftChild);
    
    if (node.leftChild.operator) {
      return `(${childSQL}) AS ${node.newName}`;
    } else {
      return `(SELECT * FROM ${childSQL}) AS ${node.newName}`;
    }
  }
}

// Initialize converter
const converter = new EnhancedRAToSQLConverter();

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

// Convert RA expression to SQL with enhanced error handling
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
    console.error("Conversion error:", error);
    document.getElementById("sqlOutput").textContent = `-- Error: ${error.message}`;
    showEnhancedError(error, raInput);
  }
}

// Enhanced SQL execution with better error handling
// function executeQuery() {
//   if (!db) {
//     showStatus("No database loaded", "error");
//     return;
//   }

//   let sqlQuery = document.getElementById("sqlOutput").textContent;
  
//   // Clean up the query - remove comment lines and trim
//   sqlQuery = sqlQuery.replace(/^--.*$/gm, '').trim();
  
//   if (!sqlQuery || sqlQuery === '') {
//     showStatus("Please convert an RA expression first", "error");
//     return;
//   }

//   console.log("Executing SQL:", sqlQuery);

//   try {
//     // Use prepared statement for better error handling
//     const stmt = db.prepare(sqlQuery);
//     const results = [];
    
//     while (stmt.step()) {
//       const row = stmt.getAsObject();
//       results.push(row);
//     }
    
//     stmt.free();

//     if (results.length === 0) {
//       document.getElementById("queryResults").innerHTML = 
//         '<div style="padding: 2rem; text-align: center; color: #666;">Query executed successfully, but returned no results.</div>';
//       showStatus("Query executed successfully (no results)", "success");
//     } else {
//       displayQueryResults(results);
//       showStatus(`Query executed successfully! (${results.length} rows)`, "success");
//     }
//   } catch (error) {
//     console.error("SQL Execution Error:", error);
//     showStatus("Execution error: " + error.message, "error");
//     document.getElementById("queryResults").innerHTML = 
//       `<div class="error">Execution Error: ${error.message}<br><br>SQL Query: <code>${sqlQuery}</code></div>`;
//   }
// }

// // Enhanced result display
// function displayQueryResults(results) {
//   const container = document.getElementById("queryResults");

//   if (!results || results.length === 0) {
//     container.innerHTML =
//       '<div style="padding: 2rem; text-align: center; color: #666;">Query executed successfully, but returned no results.</div>';
//     return;
//   }

//   // Get column names from the first result object
//   const columns = Object.keys(results[0]);
  
//   if (columns.length === 0) {
//     container.innerHTML =
//       '<div style="padding: 2rem; text-align: center; color: #666;">Query executed successfully, but returned no columns.</div>';
//     return;
//   }

//   let html = '<div class="table-container"><table>';

//   // Table Header
//   html += "<thead><tr>";
//   columns.forEach((col) => {
//     html += `<th>${col}</th>`;
//   });
//   html += "</tr></thead>";

//   // Table Rows
//   html += "<tbody>";
//   results.forEach((row) => {
//     html += "<tr>";
//     columns.forEach((col) => {
//       const cellValue = row[col];
//       html += `<td>${cellValue !== null && cellValue !== undefined ? cellValue : ""}</td>`;
//     });
//     html += "</tr>";
//   });
//   html += "</tbody></table></div>";

//   container.innerHTML = html;
// }

// Rest of the functions remain the same...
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
    document.getElementById("schemaDisplay").innerHTML = 
      `<div class="error">Error loading schema: ${error.message}</div>`;
  }
}

function showSchema() {
  const schemaSection = document.getElementById("schemaSection");
  if (schemaSection.style.display === "none") {
    schemaSection.style.display = "block";
    updateSchema();
  } else {
    schemaSection.style.display = "none";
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
  document.getElementById("queryResults").innerHTML = 
    '<div style="padding: 2rem; text-align: center; color: #666;">No query executed yet</div>';
  document.getElementById("schemaSection").style.display = "none";
}

function showStatus(message, type) {
  const dbStatus = document.getElementById("dbStatus");
  const className = type === "success" ? "success" : "error";
  dbStatus.innerHTML = `<div class="${className}">${message}</div>`;

  setTimeout(() => {
    dbStatus.innerHTML = "";
  }, 5000);
}

function showEnhancedError(error, raExpression) {
  let suggestion = "";

  if (error.message.includes("Empty expression")) {
    suggestion = "Try: π name,age (Employee)";
  } else if (error.message.includes("Expected")) {
    suggestion = "Check parentheses and operator syntax";
  } else if (error.message.includes("no such table")) {
    suggestion = "Available tables: Employee, Department, Student, Project";
  } else if (error.message.includes("condition")) {
    suggestion = "Selection format: σ condition (relation), e.g., σ age > 30 (Employee)";
  } else if (error.message.includes("attribute")) {
    suggestion = "Projection format: π attr1,attr2 (relation), e.g., π name,age (Employee)";
  }

  const errorMsg = error.message + (suggestion ? `\nSuggestion: ${suggestion}` : "");
  showStatus(errorMsg, "error");
}

// Setup drag and drop for database files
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

// Keyboard shortcuts
document.addEventListener("keydown", function (event) {
  if (event.ctrlKey && event.key === "Enter") {
    event.preventDefault();
    convertExpression();
  }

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
  setupDragDrop();

  document.getElementById("raInput").addEventListener("focus", function () {
    showStatus("Tip: Use Ctrl+Enter to convert, Ctrl+Shift+Enter to execute", "success");
  });
});