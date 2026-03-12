import * as readline from 'readline';

const frames: string[] = ['|', '/', '-', '\\'];
let i = 0;

function updateLoader(): void {
  readline.cursorTo(process.stdout, 0, 0); // Move cursor to the beginning of the line
  readline.clearLine(process.stdout, 0); // Clear the current line
  process.stdout.write(`Processing... ${frames[i]} `);
  i = (i + 1) % frames.length; // Rotate loader frames
}

// Simulate a processing task (replace with your actual logic)
async function doSomeProcessing(): Promise<string> {
  return new Promise((resolve) => {
    setTimeout(() => {
      resolve('Processing complete!');
    }, 2000); // Simulate processing time (adjust as needed)
  });
}

async function main(): Promise<void> {
  const rl: any = readline.createInterface({
    input: process.stdin,
    output: process.stdout
  });

  const intervalId = setInterval(updateLoader, 200); // Update loader every 200ms

  try {
    const result = await doSomeProcessing();
    clearInterval(intervalId);
    rl.cursorTo(process.stdout, 0, 1); // Move cursor to the next line
    console.log(result);
  } catch (error) {
    clearInterval(intervalId);
    console.error(error);
  } finally {
    rl.close(); // Close the readline interface to prevent memory leaks
  }
}

main();
