const hre = require("hardhat");
const fs = require("fs");
const path = require("path");

async function main() {
  const Crowdfunding = await hre.ethers.getContractFactory("Crowdfunding");
  const crowdfunding = await Crowdfunding.deploy();

  await crowdfunding.waitForDeployment();

  const address = await crowdfunding.getAddress();
  console.log("Crowdfunding contract deployed to:", address);
  
  // Save the address to a file for frontend use
  const contractsDir = path.join(__dirname, "..", "frontend", "contracts");

  if (!fs.existsSync(contractsDir)) {
    fs.mkdirSync(contractsDir, { recursive: true });
  }

  fs.writeFileSync(
    path.join(contractsDir, "contract-address.json"),
    JSON.stringify({ address: address }, undefined, 2)
  );

  // Copy the ABI from artifacts
  const artifactPath = path.join(__dirname, "..", "artifacts", "contracts", "Crowdfunding.sol", "Crowdfunding.json");
  if (fs.existsSync(artifactPath)) {
    const artifact = JSON.parse(fs.readFileSync(artifactPath, "utf8"));
    fs.writeFileSync(
      path.join(contractsDir, "Crowdfunding.json"),
      JSON.stringify({ abi: artifact.abi }, null, 2)
    );
  } else {
    console.warn("Artifact not found. Please compile the contract first.");
  }
}

main()
  .then(() => process.exit(0))
  .catch((error) => {
    console.error(error);
    process.exit(1);
  });

