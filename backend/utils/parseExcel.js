const xlsx = require('xlsx');

exports.parseStudentsExcel = (filePath) => {
    const workbook = xlsx.readFile(filePath);
    const sheetName = workbook.SheetNames[0];
    const sheet = workbook.Sheets[sheetName];
    const data = xlsx.utils.sheet_to_json(sheet);
    
    // Validate and map fields
    return data.map(row => ({
        name: row.Name || row.name,
        email: row.Email || row.email,
        phone: row.Phone || row.phone,
        employeeId: row.EmployeeID || row.employeeId || row.ID,
        batch: row.Batch || row.batch
    })).filter(student => student.name && student.email); // filter invalid rows
};

exports.parseQuestionsExcel = (filePath) => {
    const workbook = xlsx.readFile(filePath);
    const sheetName = workbook.SheetNames[0];
    const sheet = workbook.Sheets[sheetName];
    const data = xlsx.utils.sheet_to_json(sheet);
    
    return data.map(row => {
        const type = (row.Type || row.type || 'mcq').toLowerCase();
        
        let options = [];
        if (type === 'mcq' || type === 'msq') {
            if (row.OptionA || row['Option A']) options.push({ label: 'A', text: row.OptionA || row['Option A'] });
            if (row.OptionB || row['Option B']) options.push({ label: 'B', text: row.OptionB || row['Option B'] });
            if (row.OptionC || row['Option C']) options.push({ label: 'C', text: row.OptionC || row['Option C'] });
            if (row.OptionD || row['Option D']) options.push({ label: 'D', text: row.OptionD || row['Option D'] });
        }
        
        return {
            questionText: row.Question || row.question,
            type: type,
            options: options,
            correctAnswer: (row.CorrectAnswer || row['Correct Answer'] || '').toString(),
            marks: parseInt(row.Marks || row.marks || 1, 10),
            difficulty: (row.Difficulty || row.difficulty || 'medium').toLowerCase()
        };
    }).filter(q => q.questionText && q.correctAnswer);
};
