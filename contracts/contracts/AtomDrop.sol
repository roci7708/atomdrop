// SPDX-License-Identifier: MIT
pragma solidity ^0.8.24;
contract AtomDrop {
    struct Airdrop { address creator; uint256 perClaim; uint256 maxClaims; uint256 claimed; uint256 endAt; string dropName; }
    Airdrop[] public drops;
    mapping(uint256 => mapping(address => bool)) public hasClaimed;
    function createDrop(uint256 perClaim, uint256 maxClaims, uint256 duration, string calldata dropName) external payable returns (uint256) {
        require(msg.value >= perClaim * maxClaims, "insufficient ETH");
        drops.push(Airdrop(msg.sender, perClaim, maxClaims, 0, block.timestamp + duration, dropName));
        return drops.length - 1;
    }
    function claim(uint256 id) external {
        Airdrop storage d = drops[id];
        require(!hasClaimed[id][msg.sender], "claimed"); require(d.claimed < d.maxClaims, "exhausted");
        require(block.timestamp <= d.endAt, "expired");
        hasClaimed[id][msg.sender] = true; d.claimed++;
        payable(msg.sender).transfer(d.perClaim);
    }
    function getDrop(uint256 id) external view returns (Airdrop memory) { return drops[id]; }
    function totalDrops() external view returns (uint256) { return drops.length; }
}