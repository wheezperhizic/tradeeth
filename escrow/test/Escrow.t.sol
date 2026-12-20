// SPDX-License-Identifier: MIT
pragma solidity ^0.8.20;

import {Test} from "forge-std/Test.sol";
import {Escrow} from "../src/Escrow.sol";
import {ERC20} from "@openzeppelin/contracts/token/ERC20/ERC20.sol";

// Simple test token to simulate USDC/USDT locally
contract MockToken is ERC20 {
    constructor() ERC20("MockToken", "MOCK") {}

    function mint(address to, uint256 amount) external {
        _mint(to, amount);
    }
}

contract EscrowTest is Test {
    Escrow public escrow;
    MockToken public token;
    receive() external payable {}

    address payable public buyer;
    address payable public seller;

    function setUp() public {
        escrow = new Escrow(); // test contract is the admin
        buyer = payable(makeAddr("buyer"));
        seller = payable(makeAddr("seller"));

        // Give buyer 10 ETH and deploy mock ERC20
        vm.deal(buyer, 10 ether);
        token = new MockToken();

        // Whitelist mock token and set min amount to 10 tokens
        escrow.setTokenSupported(address(token), true);
        escrow.setMinAmount(address(token), 10 * 10**6);

        // Give buyer 1000 tokens and approve escrow
        token.mint(buyer, 1000 * 10**6);
        vm.prank(buyer);
        token.approve(address(escrow), type(uint256).max);
    }

    // 1. Existing ETH flow
    function test_NativeEscrowFlow() public {
        vm.startPrank(buyer);
        uint256 escrowId = escrow.createEscrow{value: 1 ether}(seller, address(0), 1 ether);
        vm.stopPrank();

        (address payable _buyer, address payable _seller, uint256 amount, address tokenAddr, Escrow.Status status) =
            escrow.escrows(escrowId);

        assertEq(_buyer, buyer);
        assertEq(_seller, seller);
        assertEq(amount, 1 ether);
        assertEq(tokenAddr, address(0));
        assertEq(uint256(status), uint256(Escrow.Status.Funded));
    }

    // 2. ERC-20 (USDC/USDT) flow
    function test_ERC20EscrowFlow() public {
        uint256 amount = 100 * 10**6; // 100 tokens

        vm.startPrank(buyer);
        uint256 escrowId = escrow.createEscrow(seller, address(token), amount);
        vm.stopPrank();

        // Seller renders service
        vm.prank(seller);
        escrow.renderService(escrowId);

        // Buyer releases funds
        vm.prank(buyer);
        escrow.releaseFunds(escrowId);

        // Seller gets 98 (after 2% fee), admin gets 2
        assertEq(token.balanceOf(seller), 98 * 10**6);
        assertEq(token.balanceOf(address(this)), 2 * 10**6);
    }

    // 3. Dispute flow
    function test_DisputeFlow() public {
        vm.prank(buyer);
        uint256 escrowId = escrow.createEscrow{value: 1 ether}(seller, address(0), 1 ether);

        vm.prank(seller);
        escrow.renderService(escrowId);

        vm.prank(buyer);
        escrow.openDispute(escrowId);

        uint256 sellerBefore = seller.balance;

        // Admin (this test contract) settles dispute in seller's favor
        escrow.settleDispute(escrowId, seller);

        // Seller receives 1 ETH minus 2% fee = 0.98 ETH
        assertEq(seller.balance - sellerBefore, 0.98 ether);
    }

    // 4. Whitelist rejection
    function test_UnsupportedTokenReverts() public {
        address fakeToken = makeAddr("fakeToken");

        vm.prank(buyer);
        vm.expectRevert("Unsupported token");
        escrow.createEscrow(seller, fakeToken, 100);
    }

    // 5. Two-step admin transfer
    function test_AdminTransfer() public {
        address newAdmin = makeAddr("newAdmin");

        escrow.requestAdminTransfer(newAdmin);
        assertEq(escrow.pendingAdmin(), newAdmin);

        vm.prank(newAdmin);
        escrow.acceptAdminTransfer();

        assertEq(escrow.admin(), newAdmin);
        assertEq(escrow.pendingAdmin(), address(0));
    }
}