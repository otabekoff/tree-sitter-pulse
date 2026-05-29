// Tree-sitter grammar for Pulse
// Minimal scaffold: declarations, expressions, blocks, and time/event constructs

const PREC = {
  assignment: 1,
  pipeline: 2,
  or: 3,
  and: 4,
  compare: 5,
  bit_or: 6,
  bit_xor: 7,
  bit_and: 8,
  shift: 9,
  add: 10,
  mul: 11,
  pow: 12,
  unary: 13,
  call: 14,
};

module.exports = grammar({
  name: "pulse",

  extras: ($) => [/\s/, $.comment],

  word: ($) => $.identifier,

  conflicts: ($) => [
    [$.time_expression, $.struct_literal],
    [$._expression, $.struct_literal],
    [$._expression, $.closure_param],
    [$.return_statement],
    [$.break_statement],
    [$.continue_statement],
    [$._statement, $.time_block],
    [$.block, $.expression_statement],
    [$.expression_statement, $.range_expression],
    [$.range_expression],
    [$.pattern, $._expression],
    [$.return_statement, $.range_expression],
    [$.range_expression, $.closure_expression],
    [$.type],
    [$._expression, $.closure_expression],
    [$._expression, $.closure_param, $.pattern],
    [$.array, $.pattern],
    [$.assignment_statement, $.range_expression],
    [$.tuple, $.pattern],
    [$.tuple, $.closure_expression],
    [$.closure_expression, $.pattern],
    [$.struct_literal, $.pattern],
    [$.field_init, $.field_pattern],
    [$.let_statement, $.range_expression],
    [$.var_statement, $.range_expression],
    [$.pattern],
    [$.match_statement, $.match_expression],
    [$.if_statement, $.if_expression],
    [$.match_arm, $._expression],
    [$.match_arm, $.range_expression],
  ],

  rules: {
    source_file: ($) => repeat($._top_level),

    _top_level: ($) =>
      choice(
        $.import_declaration,
        $.module_declaration,
        $.signal_declaration,
        $.memory_declaration,
        $.const_declaration,
        $.event_declaration,
        $.record_declaration,
        $.enum_declaration,
        $.type_alias,
        $.function_declaration,
        $.flow_declaration,
        $.time_block,
        $.event_handler,
        $.when_block,
        $.until_block,
        $.watchdog_declaration,
      ),

    // Declarations
    import_declaration: ($) =>
      seq(
        "import",
        $.module_path,
        optional(seq("as", $.identifier)),
        optional($.scoped_imports),
      ),

    scoped_imports: ($) => seq(".{", commaSep1($.identifier), "}"),

    module_path: ($) => seq($.identifier, repeat(seq(".", $.identifier))),

    module_declaration: ($) => seq("module", $.identifier),

    signal_declaration: ($) =>
      seq(
        "signal",
        optional($.type_annotation),
        $.identifier,
        optional(seq("=", $._expression)),
      ),
    memory_declaration: ($) =>
      seq(
        "memory",
        optional($.type_annotation),
        $.identifier,
        optional($.memory_opts),
        "=",
        $._expression,
      ),
    const_declaration: ($) =>
      seq(
        "const",
        $.identifier,
        optional($.type_annotation),
        "=",
        $._expression,
      ),

    memory_opts: ($) => seq("(", commaSep1($.memory_opt), ")"),
    memory_opt: ($) => choice(seq("last", ":", $._expression), "persist"),

    event_declaration: ($) =>
      seq("event", $.identifier, optional($.field_list)),

    record_declaration: ($) =>
      seq("record", $.identifier, optional($.type_params), $.field_block),
    enum_declaration: ($) =>
      seq("enum", $.identifier, "{", repeat($.enum_variant), "}"),
    enum_variant: ($) => seq($.identifier, optional($.field_list)),

    type_alias: ($) =>
      seq("type", $.identifier, optional($.type_params), "=", $.type),

    function_declaration: ($) =>
      seq(
        "fn",
        $.identifier,
        optional($.type_params),
        $.param_list,
        optional(seq("->", $.type)),
        $.block,
      ),
    flow_declaration: ($) =>
      seq(
        "flow",
        $.identifier,
        optional($.type_params),
        $.param_list,
        "->",
        $.type,
        $.block,
      ),

    field_block: ($) => seq("{", repeat($.field_decl), "}"),
    field_list: ($) => seq("(", commaSep1($.field_decl), ")"),
    field_decl: ($) =>
      seq($.identifier, ":", $.type, optional(seq("=", $._expression))),

    param_list: ($) => seq("(", commaSep($.param), ")"),
    param: ($) =>
      seq($.identifier, ":", $.type, optional(seq("=", $._expression))),

    type_params: ($) => seq("<", commaSep1($.type_param), ">"),
    type_param: ($) => seq($.identifier, optional(seq(":", $.type_constraint))),
    type_constraint: ($) => $.type,

    type_annotation: ($) => seq(":", $.type),

    type: ($) =>
      choice(
        $.identifier,
        "int",
        "float",
        "bool",
        "string",
        "byte",
        "duration",
        "timestamp",
        "unit",
        seq("signal", "<", $.type, optional(seq("where", $._expression)), ">"),
        seq("stream", "<", $.type, ">"),
        seq("memory", "<", $.type, ">"),
        seq("[", optional($.type), "]", $.type),
        seq("[", $.number, "]", $.type),
        seq("(", commaSep1($.type), ")"),
        seq($.type, "?"),
      ),

    // Blocks
    block: ($) => seq("{", repeat($._statement), optional($._expression), "}"),

    // Statements
    _statement: ($) =>
      choice(
        $.let_statement,
        $.var_statement,
        $.assignment_statement,
        $.return_statement,
        $.if_statement,
        $.match_statement,
        $.loop_statement,
        $.while_statement,
        $.for_statement,
        $.break_statement,
        $.continue_statement,
        $.time_block,
        $.event_handler,
        $.when_block,
        $.until_block,
        $.within_block,
        $.expression_statement,
      ),

    let_statement: ($) =>
      seq("let", $.pattern, optional($.type_annotation), "=", $._expression),
    var_statement: ($) =>
      seq("var", $.identifier, optional($.type_annotation), "=", $._expression),
    assignment_statement: ($) => seq($.place, $.assign_op, $._expression),

    place: ($) => choice($.identifier, $.field_expression, $.index_expression),

    assign_op: ($) =>
      choice("=", "+=", "-=", "*=", "/=", "%=", "&=", "|=", "^=", "<<=", ">>="),

    return_statement: ($) => seq("return", optional($._expression)),
    break_statement: ($) => seq("break", optional($.label)),
    continue_statement: ($) => seq("continue", optional($.label)),

    expression_statement: ($) => $._expression,

    if_statement: ($) =>
      prec.right(
        seq(
          "if",
          $._expression,
          $.block,
          repeat(seq("else", "if", $._expression, $.block)),
          optional(seq("else", $.block)),
        ),
      ),

    match_statement: ($) =>
      seq("match", $._expression, "{", repeat($.match_arm), "}"),
    match_arm: ($) =>
      seq(
        $.pattern,
        optional(seq("if", $._expression)),
        "=>",
        choice($._expression, $.block),
      ),

    loop_statement: ($) => seq(optional($.label), "loop", $.block),
    while_statement: ($) =>
      seq(optional($.label), "while", $._expression, $.block),
    for_statement: ($) =>
      seq(optional($.label), "for", $.pattern, "in", $._expression, $.block),

    // Time blocks
    time_block: ($) =>
      choice($.every_block, $.after_block, $.within_block, $.timer_declaration),

    time_expression: ($) =>
      choice(
        $.duration_literal,
        $.number,
        $.identifier,
        $.call_expression,
        $.field_expression,
        $.binary_expression,
      ),

    every_block: ($) =>
      seq(
        "every",
        $.time_expression,
        optional(seq("±", $.time_expression)),
        optional(seq("at", $.time_expression)),
        $.block,
      ),
    after_block: ($) => seq("after", $.time_expression, $.block),
    within_block: ($) =>
      seq(
        "within",
        $.time_expression,
        $.block,
        optional(seq("fault", $.block)),
      ),
    timer_declaration: ($) =>
      seq("timer", $.identifier, "=", "every", $.time_expression, $.block),

    when_block: ($) =>
      seq(
        "when",
        $._expression,
        optional(seq("for", $.time_expression)),
        optional(seq("debounce", $.time_expression)),
        $.block,
      ),
    until_block: ($) =>
      seq(
        "until",
        $._expression,
        optional(seq("for", $.time_expression)),
        $.block,
      ),

    watchdog_declaration: ($) =>
      seq("watchdog", "(", "timeout", ":", $.time_expression, ")", $.block),

    // Event handling
    event_handler: ($) =>
      seq(
        "on",
        $.event_path,
        optional("once"),
        optional(seq("if", $._expression)),
        $.block,
      ),
    event_path: ($) => seq($.identifier, repeat(seq(".", $.identifier))),

    // Expressions
    _expression: ($) =>
      choice(
        $.binary_expression,
        $.unary_expression,
        $.call_expression,
        $.field_expression,
        $.index_expression,
        $.range_expression,
        $.closure_expression,
        $.if_expression,
        $.match_expression,
        $.block,
        $.tuple,
        $.array,
        $.struct_literal,
        $.identifier,
        $.number,
        $.duration_literal,
        $.string,
        $.boolean,
        $.nil,
      ),

    binary_expression: ($) =>
      choice(
        prec.left(PREC.pipeline, seq($._expression, "|>", $._expression)),
        prec.right(PREC.assignment, seq($._expression, "??", $._expression)),
        prec.left(
          PREC.or,
          seq($._expression, choice("||", "or"), $._expression),
        ),
        prec.left(
          PREC.and,
          seq($._expression, choice("&&", "and"), $._expression),
        ),
        prec.left(
          PREC.compare,
          seq(
            $._expression,
            choice("==", "!=", "<", "<=", ">", ">=", "is"),
            $._expression,
          ),
        ),
        prec.left(PREC.bit_or, seq($._expression, "|", $._expression)),
        prec.left(PREC.bit_xor, seq($._expression, "^", $._expression)),
        prec.left(PREC.bit_and, seq($._expression, "&", $._expression)),
        prec.left(
          PREC.shift,
          seq($._expression, choice("<<", ">>", ">>>"), $._expression),
        ),
        prec.left(
          PREC.add,
          seq($._expression, choice("+", "-"), $._expression),
        ),
        prec.left(
          PREC.mul,
          seq($._expression, choice("*", "/", "//", "%"), $._expression),
        ),
        prec.right(PREC.pow, seq($._expression, "**", $._expression)),
      ),

    unary_expression: ($) =>
      prec.right(PREC.unary, seq(choice("-", "!", "~", "not"), $._expression)),

    call_expression: ($) =>
      prec(PREC.call, seq($._expression, "(", commaSep($._expression), ")")),
    field_expression: ($) =>
      prec(PREC.call, seq($._expression, ".", $.identifier)),
    index_expression: ($) =>
      prec(PREC.call, seq($._expression, "[", $._expression, "]")),

    range_expression: ($) =>
      choice(
        seq($._expression, "..", $._expression),
        seq($._expression, "..=", $._expression),
        seq($._expression, ".."),
        seq("..", $._expression),
      ),

    closure_expression: ($) =>
      choice(
        seq(
          "(",
          commaSep($.closure_param),
          ")",
          "=>",
          choice($._expression, $.block),
        ),
        seq($.identifier, "=>", $._expression),
      ),
    closure_param: ($) => seq($.identifier, optional($.type_annotation)),

    if_expression: ($) =>
      seq(
        "if",
        $._expression,
        $.block,
        "else",
        choice($.block, $.if_expression),
      ),
    match_expression: ($) =>
      seq("match", $._expression, "{", repeat($.match_arm), "}"),

    tuple: ($) => seq("(", commaSep1($._expression), ")"),
    array: ($) => seq("[", commaSep($._expression), "]"),

    struct_literal: ($) => seq($.identifier, "{", commaSep($.field_init), "}"),
    field_init: ($) =>
      choice(seq($.identifier, ":", $._expression), $.identifier),

    // Patterns
    pattern: ($) =>
      choice(
        "_",
        $.identifier,
        $.number,
        $.string,
        $.boolean,
        $.nil,
        seq("(", commaSep1($.pattern), ")"),
        seq("[", commaSep($.pattern), "]"),
        seq($.identifier, "(", commaSep($.pattern), ")"),
        seq($.identifier, "{", commaSep($.field_pattern), "}"),
        $.range_expression,
        seq($.pattern, "|", $.pattern),
      ),
    field_pattern: ($) =>
      choice(seq($.identifier, ":", $.pattern), $.identifier),

    // Literals
    number: ($) => /\d+(\.\d+)?([eE][+-]?\d+)?/,
    duration_literal: ($) => /\d+(ns|us|ms|s|min|h|d)/,
    string: ($) =>
      choice(
        seq('"', repeat(choice(/[^"\\]/, /\\./)), '"'),
        seq('"""', /[\s\S]*/, '"""'),
      ),
    boolean: ($) => choice("true", "false"),
    nil: ($) => "nil",

    identifier: ($) => /[a-zA-Z_][a-zA-Z0-9_]*/,

    label: ($) => seq("'", $.identifier),

    comment: ($) =>
      token(choice(seq("//", /[^\n]*/), seq("/*", /[\s\S]*?/, "*/"))),
  },
});

function commaSep(rule) {
  return optional(commaSep1(rule));
}

function commaSep1(rule) {
  return seq(rule, repeat(seq(",", rule)));
}
