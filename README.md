# 🔄 Relational Algebra to SQL Converter

A web-based tool that translates Relational Algebra expressions into SQL queries and executes them against a live, in-browser database. Built with Vanilla JavaScript, HTML, and CSS.

![HTML5](https://img.shields.io/badge/html5-%23E34F26.svg?style=for-the-badge&logo=html5&logoColor=white)
![CSS3](https://img.shields.io/badge/css3-%231572B6.svg?style=for-the-badge&logo=css3&logoColor=white)
![JavaScript](https://img.shields.io/badge/javascript-%23323330.svg?style=for-the-badge&logo=javascript&logoColor=%23F7DF1E)
![SQLite](https://img.shields.io/badge/sqlite-%2307405e.svg?style=for-the-badge&logo=sqlite&logoColor=white)
![License: MIT](https://img.shields.io/badge/License-MIT-yellow.svg)

---

## 📜 Introduction

This project is designed to bridge the gap between the theoretical concepts of **Relational Algebra (RA)** and the practical application of **SQL**. It provides an intuitive interface for students, developers, and database enthusiasts to write RA expressions, see their immediate SQL translation, and run the query against a sample or user-provided database, all within the browser.



---

## ✨ Features

* **Real-time Conversion**: Instantly translates RA expressions into clean, readable SQL.
* **Core Operator Support**: Handles all fundamental RA operators including Selection (σ), Projection (π), Union (∪), Difference (−), Cartesian Product (×), and Intersection (∩).
* **Nested Query Handling**: The recursive parser correctly processes complex, nested RA expressions.
* **Live Database Execution**: Utilizes **SQL.js** (SQLite compiled to WebAssembly) to create a fully functional in-browser database for executing queries.
* **Custom Database Support**: Users can upload their own `.db`, `.sqlite`, or `.sqlite3` files via drag-and-drop or file selection.
* **Built-in Sample Data**: Comes pre-loaded with a sample database containing `Employee`, `Department`, and `Student` tables to get started quickly.
* **Modern UI**: A responsive, dark-themed interface designed for a great user experience.
* **Schema Viewer**: Easily inspect the tables, columns, and primary keys of the loaded database.

---

## 🔧 How to Use

1.  **Enter Expression**: Type your Relational Algebra expression into the input text area.
2.  **Convert to SQL**: Click the `Convert to SQL` button (or press `Ctrl+Enter`). The generated SQL will appear in the output panel.
3.  **Execute Query**: Click the `Execute Query` button (or press `Ctrl+Shift+Enter`) to run the generated SQL against the loaded database.
4.  **View Results**: The query results will be displayed in a table below.
5.  **(Optional) Upload Database**: Click the file upload area to select your own SQLite database file.

---

## 🧮 Supported Operators

| Operator | Symbol | Syntax Example | SQL Translation |
| :--- | :---: | :--- | :--- |
| **Selection** | σ | `σ age > 30 (Employee)` | `SELECT * FROM Employee WHERE age > 30` |
| **Projection** | π | `π name, salary (Employee)` | `SELECT name, salary FROM Employee` |
| **Union** | ∪ | `∪(Table1, Table2)` | `(SELECT * FROM Table1) UNION (SELECT * FROM Table2)` |
| **Difference** | − | `−(Table1, Table2)` | `(SELECT * FROM Table1) EXCEPT (SELECT * FROM Table2)`|
| **Cartesian Product**| × | `×(Employee, Department)` | `SELECT * FROM Employee CROSS JOIN Department` |
| **Intersection** | ∩ | `∩(Table1, Table2)` | `(SELECT * FROM Table1) INTERSECT (SELECT * FROM Table2)`|

---

## 🛠️ Technology Stack

* **Frontend**: HTML5, CSS3, Vanilla JavaScript (ES6+)
* **Database Engine**: [SQL.js](https://sql.js.org/) (SQLite compiled to WebAssembly)
* **Core Logic**: A custom-built pipeline for translation:
    1.  **Tokenizer**: Scans the input string and breaks it into tokens.
    2.  **Parser**: Builds an Abstract Syntax Tree (AST) from the tokens to understand the expression's structure.
    3.  **Converter**: Traverses the AST to generate the final SQL string.

---

## 🚀 Local Setup

To run this project on your local machine:

1.  **Clone the repository:**
    ```sh
    git clone [https://github.com/your-username/ra-to-sql-converter.git](https://github.com/your-username/ra-to-sql-converter.git)
    ```
2.  **Navigate to the directory:**
    ```sh
    cd ra-to-sql-converter
    ```
3.  **Open the HTML file:**
    Simply open the `index.html` file in your favorite web browser. For best results, use a live server extension in your code editor (like VS Code's Live Server) to serve the files.

---

## 💡 Future Improvements

* [ ] Direct support for **Join operators** (`⨝`) and **Outer Joins**.
* [ ] Support for the **Rename** (`ρ`) operator.
* [ ] Real-time syntax error highlighting in the input area.
* [ ] A light/dark theme switcher.
* [ ] Ability to export query results to CSV or JSON.

---

## 📄 License

This project is licensed under the MIT License. See the `LICENSE` file for details.
