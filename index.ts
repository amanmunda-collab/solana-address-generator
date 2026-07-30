import { createKeyPairFromPrivateKeyBytes, getAddressFromPublicKey } from '@solana/kit';
import bs58 from 'bs58';
import * as fs from 'fs';
import * as readline from 'readline';

// Create a readline interface to take user input from the terminal
const rl = readline.createInterface({
    input: process.stdin,
    output: process.stdout
});

// Function to generate a single Solana Keypair using the "Pro Tip" raw bytes method
async function generateKeyData() {
    // 1. Generate 32 raw bytes first
    const rawBytes = globalThis.crypto.getRandomValues(new Uint8Array(32));
    
    // 2. Create key pair from those raw bytes
    const keyPair = await createKeyPairFromPrivateKeyBytes(rawBytes);
    
    // 3. Get the Base58 Public Address
    const address = await getAddressFromPublicKey(keyPair.publicKey);
    
    // 4. Export the raw public key bytes to create the full 64-byte secret
    const rawPubKey = await globalThis.crypto.subtle.exportKey('raw', keyPair.publicKey);
    const pubKeyBytes = new Uint8Array(rawPubKey);
    
    // Construct the 64-byte array (32 bytes secret + 32 bytes public)
    const fullSecretKey = new Uint8Array(64);
    fullSecretKey.set(rawBytes, 0); // first 32 bytes are the raw private seed
    fullSecretKey.set(pubKeyBytes, 32); // last 32 bytes are the public key
    
    // Convert to formats
    const base58PrivateKey = bs58.encode(fullSecretKey);
    // Wrap the JSON array in double quotes so the commas don't break the CSV columns
    const jsonByteArray = `"[${fullSecretKey.join(',')}]"`; 

    return { address, base58PrivateKey, jsonByteArray };
}

// Function to handle the generation loop and CSV writing
async function generateAndSave(amount: number) {
    console.log(`\n⚙️  Generating ${amount} Solana address(es)...`);
    
    const results = [];
    // Add CSV Headers
    results.push("Public Address,Base58 Private Key,JSON Byte Array");

    for (let i = 0; i < amount; i++) {
        const { address, base58PrivateKey, jsonByteArray } = await generateKeyData();
        results.push(`${address},${base58PrivateKey},${jsonByteArray}`);
    }

    // Save to CSV file
    const filename = `solana_keys_${Date.now()}.csv`;
    fs.writeFileSync(filename, results.join("\n"));
    
    console.log(`✅ Successfully generated ${amount} keys!`);
    console.log(`📂 Saved to: ${filename}\n`);
    process.exit(0);
}

// Main CLI Menu
function startCLI() {
    console.log("=========================================");
    console.log("🔑 Solana Test Key Generator CLI");
    console.log("=========================================");
    console.log("How many addresses would you like to generate?");
    console.log("(a) - 1 Address");
    console.log("(b) - 10 Addresses");
    console.log("(c) - 50 Addresses");
    console.log("(d) - 100 Addresses");
    
    rl.question("\nEnter your choice, how many addresses to generate \n  (a = 1 /b = 10 /c = 50 /d = 100): ", (answer) => {
        // Convert input to lowercase to handle 'A', 'B', etc.
        const choice = answer.trim().toLowerCase();

        switch (choice) {
            case 'a':
                generateAndSave(1);
                break;
            case 'b':
                generateAndSave(10);
                break;
            case 'c':
                generateAndSave(50);
                break;
            case 'd':
                generateAndSave(100);
                break;
            default:
                console.log("❌ Invalid choice. Please run the script again and select a, b, c, or d.");
                process.exit(1);
        }
    });
}

// Run the application
startCLI();